export type LogContext = Record<string, unknown>;

function timestamp(): string {
  return new Date().toISOString();
}

export function createTraceId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function maskEmail(email?: string | null): string | null {
  if (!email || !email.includes('@')) return null;
  const [local, domain] = email.split('@');
  if (!local || !domain) return null;

  if (local.length <= 2) {
    return `${local[0] || '*'}***@${domain}`;
  }

  return `${local[0]}***${local[local.length - 1]}@${domain}`;
}

export function textStats(value?: string | null): { hasValue: boolean; length: number } {
  if (!value) return { hasValue: false, length: 0 };
  return { hasValue: true, length: value.length };
}

export function getErrorDetails(error: unknown): LogContext {
  const err = error as {
    name?: string;
    message?: string;
    code?: string | number;
    status?: number;
    stack?: string;
    response?: {
      status?: number;
      data?: unknown;
    };
  };

  return {
    name: err?.name || 'Error',
    message: err?.message || 'Unknown error',
    code: err?.code,
    status: err?.status || err?.response?.status,
    responseData: err?.response?.data,
    stack: err?.stack,
  };
}

export function logInfo(event: string, context: LogContext = {}): void {
  console.log(`[${timestamp()}] ${event}`, context);
}

export function logWarn(event: string, context: LogContext = {}): void {
  console.warn(`[${timestamp()}] ${event}`, context);
}

export function logError(event: string, context: LogContext = {}): void {
  console.error(`[${timestamp()}] ${event}`, context);
}
