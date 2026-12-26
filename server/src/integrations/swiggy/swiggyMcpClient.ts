import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { config } from '../../config/env.js';
import { ExternalIntegrationError, UnauthorizedError } from '../../utils/errors.js';
import { logger } from '../../utils/logger.js';
import type { SwiggyAuthManager } from './swiggyAuthManager.js';

export interface DiscoveredToolSchema {
  name: string;
  description?: string;
  inputSchema?: Record<string, unknown>;
}

const BLOCKED_ORDER_TOOLS = new Set([
  'place_food_order',
  'place_order',
  'confirm_order',
  'create_payment',
]);

export class SwiggyMcpClient {
  private client: Client | null = null;
  private discoveredTools: DiscoveredToolSchema[] = [];
  private lastError: string | null = null;

  constructor(private readonly authManager: SwiggyAuthManager) {}

  private async connectWithToken(accessToken: string): Promise<Client> {
    const transport = new StreamableHTTPClientTransport(new URL(config.swiggy.mcpUrl), {
      requestInit: {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    });

    const client = new Client({
      name: 'nutrilens-server',
      version: '1.0.0',
    });

    await client.connect(transport);
    return client;
  }

  public async ensureConnected(): Promise<Client> {
    const token = await this.authManager.getValidAccessToken();
    if (this.client) {
      return this.client;
    }

    try {
      this.client = await this.connectWithToken(token);
      await this.discoverTools();
      this.lastError = null;
      return this.client;
    } catch (err) {
      this.client = null;
      const msg = err instanceof Error ? err.message : String(err);
      this.lastError = msg;
      throw new ExternalIntegrationError(`Failed to connect to Swiggy MCP server: ${msg}`);
    }
  }

  public async discoverTools(): Promise<DiscoveredToolSchema[]> {
    const client = this.client ?? (await this.ensureConnected());
    const result = await client.listTools();
    this.discoveredTools = (result.tools || []).map((t) => ({
      name: t.name,
      description: t.description,
      inputSchema: t.inputSchema as Record<string, unknown> | undefined,
    }));
    logger.info('Discovered Swiggy MCP tools', { count: this.discoveredTools.length });
    return this.discoveredTools;
  }

  public getDiscoveredTools(): DiscoveredToolSchema[] {
    return this.discoveredTools;
  }

  public getLastError(): string | null {
    return this.lastError;
  }

  public async resetConnection(): Promise<void> {
    if (this.client) {
      try {
        await this.client.close();
      } catch {
        // ignore close errors
      }
      this.client = null;
    }
    this.discoveredTools = [];
  }

  public async callTool<T = Record<string, unknown>>(
    name: string,
    args: Record<string, unknown> = {}
  ): Promise<T> {
    if (BLOCKED_ORDER_TOOLS.has(name)) {
      throw new ExternalIntegrationError(
        `Tool "${name}" is intentionally blocked by NutriLens safety guardrails. Real orders and payments are disabled in this prototype.`,
        undefined,
        403
      );
    }

    const runCall = async (): Promise<T> => {
      const client = await this.ensureConnected();
      const result = await client.callTool({
        name,
        arguments: args,
      });

      if (result.isError) {
        const firstText = Array.isArray(result.content)
          ? (result.content.find((c) => c.type === 'text') as { text?: string } | undefined)?.text
          : undefined;
        throw new ExternalIntegrationError(
          firstText || `Swiggy MCP tool "${name}" returned an error.`
        );
      }

      if (result.structuredContent && typeof result.structuredContent === 'object') {
        const sc = result.structuredContent as Record<string, unknown>;
        if (sc.success === false && sc.error && typeof sc.error === 'object') {
          const errMsg = (sc.error as { message?: string }).message || 'Swiggy tool failure';
          throw new ExternalIntegrationError(errMsg);
        }
        return (sc.data ?? sc) as T;
      }

      if (Array.isArray(result.content)) {
        const textBlock = result.content.find((c) => c.type === 'text') as
          | { text?: string }
          | undefined;
        if (textBlock?.text) {
          try {
            const parsed = JSON.parse(textBlock.text) as Record<string, unknown>;
            if (parsed.success === false && parsed.error) {
              throw new ExternalIntegrationError(
                (parsed.error as { message?: string }).message || 'Swiggy tool failure'
              );
            }
            return (parsed.data ?? parsed) as T;
          } catch (e) {
            if (e instanceof ExternalIntegrationError) throw e;
            return { message: textBlock.text } as unknown as T;
          }
        }
      }

      return {} as T;
    };

    try {
      const data = await runCall();
      this.lastError = null;
      return data;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('401') || msg.includes('-32001')) {
        logger.warn('Swiggy MCP returned 401/-32001; attempting token refresh and reconnect');
        try {
          await this.resetConnection();
          await this.authManager.refreshAccessToken();
          return await runCall();
        } catch (refreshErr) {
          this.lastError =
            refreshErr instanceof Error ? refreshErr.message : String(refreshErr);
          throw new UnauthorizedError(
            'Swiggy session expired and could not be refreshed. Please re-authenticate.'
          );
        }
      }
      this.lastError = msg;
      throw err;
    }
  }
}
