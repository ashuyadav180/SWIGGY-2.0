const SENSITIVE_KEYS = new Set([
  'access_token',
  'refresh_token',
  'code_verifier',
  'client_secret',
  'authorization',
  'token',
  'password',
]);

function redactObject(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') {
    if (value.startsWith('Bearer ')) return 'Bearer [REDACTED]';
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(redactObject);
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEYS.has(k.toLowerCase())) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = redactObject(v);
      }
    }
    return out;
  }
  return value;
}

export const logger = {
  info(message: string, meta?: unknown) {
    if (meta !== undefined) {
      console.log(`[INFO] ${message}`, JSON.stringify(redactObject(meta)));
    } else {
      console.log(`[INFO] ${message}`);
    }
  },
  warn(message: string, meta?: unknown) {
    if (meta !== undefined) {
      console.warn(`[WARN] ${message}`, JSON.stringify(redactObject(meta)));
    } else {
      console.warn(`[WARN] ${message}`);
    }
  },
  error(message: string, meta?: unknown) {
    if (meta !== undefined) {
      console.error(`[ERROR] ${message}`, JSON.stringify(redactObject(meta)));
    } else {
      console.error(`[ERROR] ${message}`);
    }
  },
};
