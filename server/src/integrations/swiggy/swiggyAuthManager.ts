import crypto from 'node:crypto';
import { config } from '../../config/env.js';
import { ExternalIntegrationError, UnauthorizedError, ValidationError } from '../../utils/errors.js';
import { logger } from '../../utils/logger.js';

export interface OAuthMetadata {
  issuer: string;
  authorization_endpoint: string;
  token_endpoint: string;
  registration_endpoint?: string;
  scopes_supported?: string[];
}

interface PendingPkceSession {
  state: string;
  codeVerifier: string;
  redirectUri: string;
  clientId: string;
  createdAt: number;
}

interface TokenSession {
  accessToken: string;
  refreshToken?: string;
  tokenType: string;
  expiresAt: number;
  scope?: string;
}

const DEFAULT_METADATA: OAuthMetadata = {
  issuer: 'https://mcp.swiggy.com/auth',
  authorization_endpoint: 'https://mcp.swiggy.com/auth/authorize',
  token_endpoint: 'https://mcp.swiggy.com/auth/token',
  registration_endpoint: 'https://mcp.swiggy.com/auth/register',
  scopes_supported: ['mcp:tools', 'mcp:resources', 'mcp:prompts'],
};

export class SwiggyAuthManager {
  private metadata: OAuthMetadata | null = null;
  private registeredClientId: string = config.swiggy.clientId;
  private registeredClientSecret: string = config.swiggy.clientSecret;
  private pendingSessions = new Map<string, PendingPkceSession>();
  private tokenSession: TokenSession | null = null;

  public async discoverMetadata(): Promise<OAuthMetadata> {
    if (this.metadata) return this.metadata;

    try {
      const origin = new URL(config.swiggy.mcpUrl).origin;
      const res = await fetch(`${origin}/.well-known/oauth-authorization-server`, {
        headers: { Accept: 'application/json' },
      });
      if (res.ok) {
        const data = (await res.json()) as OAuthMetadata;
        if (data.authorization_endpoint && data.token_endpoint) {
          this.metadata = data;
          return data;
        }
      }
    } catch (err) {
      logger.warn('Failed to fetch Swiggy OAuth discovery metadata; using documented endpoints', {
        error: err instanceof Error ? err.message : String(err),
      });
    }

    this.metadata = DEFAULT_METADATA;
    return this.metadata;
  }

  public async ensureClientRegistration(): Promise<{ clientId: string; clientSecret?: string }> {
    if (this.registeredClientId) {
      return {
        clientId: this.registeredClientId,
        clientSecret: this.registeredClientSecret || undefined,
      };
    }

    const meta = await this.discoverMetadata();
    const registrationEndpoint = meta.registration_endpoint || DEFAULT_METADATA.registration_endpoint!;

    try {
      const res = await fetch(registrationEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          client_name: 'NutriLens Local Prototype',
          redirect_uris: [config.swiggy.redirectUri],
          grant_types: ['authorization_code', 'refresh_token'],
          response_types: ['code'],
          token_endpoint_auth_method: 'none',
          scope: 'mcp:tools mcp:resources',
        }),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new ExternalIntegrationError(
          `Swiggy Dynamic Client Registration failed (${res.status}). Configure SWIGGY_CLIENT_ID in .env or verify redirect URI allowlist.`,
          { status: res.status, body: text }
        );
      }

      const data = (await res.json()) as { client_id?: string; client_secret?: string };
      if (!data.client_id) {
        throw new ExternalIntegrationError('Swiggy DCR response did not include client_id.');
      }

      this.registeredClientId = data.client_id;
      this.registeredClientSecret = data.client_secret || '';
      logger.info('Completed Swiggy OAuth Dynamic Client Registration');
      return {
        clientId: this.registeredClientId,
        clientSecret: this.registeredClientSecret || undefined,
      };
    } catch (err) {
      if (err instanceof ExternalIntegrationError) throw err;
      throw new ExternalIntegrationError(
        `Unable to reach Swiggy OAuth registration endpoint: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }

  public async createAuthorizationUrl(): Promise<{ authorizationUrl: string; state: string }> {
    const meta = await this.discoverMetadata();
    const { clientId } = await this.ensureClientRegistration();

    const codeVerifier = crypto.randomBytes(32).toString('base64url');
    const codeChallenge = crypto
      .createHash('sha256')
      .update(codeVerifier)
      .digest('base64url');
    const state = crypto.randomBytes(24).toString('hex');

    // Prune stale pending states older than 10 minutes
    const cutoff = Date.now() - 10 * 60 * 1000;
    for (const [key, sess] of this.pendingSessions.entries()) {
      if (sess.createdAt < cutoff) {
        this.pendingSessions.delete(key);
      }
    }

    this.pendingSessions.set(state, {
      state,
      codeVerifier,
      redirectUri: config.swiggy.redirectUri,
      clientId,
      createdAt: Date.now(),
    });

    const authUrl = new URL(meta.authorization_endpoint);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('client_id', clientId);
    authUrl.searchParams.set('redirect_uri', config.swiggy.redirectUri);
    authUrl.searchParams.set('code_challenge', codeChallenge);
    authUrl.searchParams.set('code_challenge_method', 'S256');
    authUrl.searchParams.set('state', state);
    authUrl.searchParams.set('scope', 'mcp:tools mcp:resources');

    return {
      authorizationUrl: authUrl.toString(),
      state,
    };
  }

  public async handleCallback(code: string, state: string): Promise<void> {
    if (!code || !state) {
      throw new ValidationError('Missing authorization code or state in OAuth callback.');
    }

    const pending = this.pendingSessions.get(state);
    if (!pending) {
      throw new UnauthorizedError('Invalid or expired OAuth state parameter. Restart authorization.');
    }
    this.pendingSessions.delete(state);

    const meta = await this.discoverMetadata();
    const body: Record<string, string> = {
      grant_type: 'authorization_code',
      code,
      code_verifier: pending.codeVerifier,
      redirect_uri: pending.redirectUri,
      client_id: pending.clientId,
    };
    if (this.registeredClientSecret) {
      body.client_secret = this.registeredClientSecret;
    }

    const res = await fetch(meta.token_endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const errBody = await res.text();
      throw new ExternalIntegrationError(
        `Swiggy token exchange failed (${res.status}).`,
        { status: res.status, body: errBody },
        502
      );
    }

    const tokenData = (await res.json()) as {
      access_token: string;
      refresh_token?: string;
      token_type?: string;
      expires_in?: number;
      scope?: string;
    };

    if (!tokenData.access_token) {
      throw new ExternalIntegrationError('Swiggy token response did not contain access_token.');
    }

    const expiresInMs = (tokenData.expires_in ?? 3600) * 1000;
    this.tokenSession = {
      accessToken: tokenData.access_token,
      refreshToken: tokenData.refresh_token,
      tokenType: tokenData.token_type || 'Bearer',
      expiresAt: Date.now() + expiresInMs,
      scope: tokenData.scope,
    };

    logger.info('Swiggy OAuth session established cleanly');
  }

  public async refreshAccessToken(): Promise<string> {
    if (!this.tokenSession?.refreshToken) {
      throw new UnauthorizedError('No Swiggy refresh token available. Re-authentication required.');
    }

    const meta = await this.discoverMetadata();
    const res = await fetch(meta.token_endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        grant_type: 'refresh_token',
        refresh_token: this.tokenSession.refreshToken,
      }),
    });

    if (!res.ok) {
      this.tokenSession = null;
      throw new UnauthorizedError('Swiggy refresh token rejected or expired. Please sign in again.');
    }

    const tokenData = (await res.json()) as {
      access_token: string;
      refresh_token?: string;
      token_type?: string;
      expires_in?: number;
    };

    const expiresInMs = (tokenData.expires_in ?? 2592000) * 1000;
    this.tokenSession = {
      accessToken: tokenData.access_token,
      refreshToken: tokenData.refresh_token || this.tokenSession.refreshToken,
      tokenType: tokenData.token_type || 'Bearer',
      expiresAt: Date.now() + expiresInMs,
      scope: this.tokenSession.scope,
    };

    return this.tokenSession.accessToken;
  }

  public async getValidAccessToken(): Promise<string> {
    if (!this.tokenSession) {
      throw new UnauthorizedError('Swiggy is not connected. Complete OAuth sign-in first.');
    }

    // Proactively refresh when <= 60 seconds remain
    if (this.tokenSession.expiresAt - Date.now() <= 60_000) {
      return this.refreshAccessToken();
    }

    return this.tokenSession.accessToken;
  }

  public async disconnect(): Promise<void> {
    if (this.tokenSession?.accessToken) {
      try {
        const origin = new URL(config.swiggy.mcpUrl).origin;
        await fetch(`${origin}/auth/logout`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.tokenSession.accessToken}`,
          },
        });
      } catch (err) {
        logger.warn('Swiggy remote logout call failed during disconnect', {
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }
    this.tokenSession = null;
    this.pendingSessions.clear();
  }

  public isConnected(): boolean {
    return Boolean(this.tokenSession && this.tokenSession.expiresAt > Date.now());
  }

  public hasClientRegistration(): boolean {
    return Boolean(this.registeredClientId);
  }

  public getTokenExpiryIso(): string | null {
    return this.tokenSession ? new Date(this.tokenSession.expiresAt).toISOString() : null;
  }
}
