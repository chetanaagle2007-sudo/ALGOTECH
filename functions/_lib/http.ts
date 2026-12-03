import { sanitizeSingleLine } from '../api/emailService.ts';

export const SECURITY_HEADERS: Record<string, string> = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
};

export function generateCorrelationId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function jsonResponse(
  payload: Record<string, unknown>,
  status = 200,
  correlationId?: string,
  extraHeaders: Record<string, string> = {},
): Response {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json; charset=utf-8',
    ...SECURITY_HEADERS,
    ...extraHeaders,
  };
  if (correlationId) {
    headers['X-Correlation-ID'] = correlationId;
  }
  return new Response(JSON.stringify(correlationId ? { ...payload, correlationId } : payload), {
    status,
    headers,
  });
}

export function pdfResponse(
  bytes: Uint8Array,
  fileName: string,
  correlationId?: string,
): Response {
  const safeName = fileName.replace(/[^A-Za-z0-9._-]/g, '_');
  const headers: Record<string, string> = {
    'Content-Type': 'application/pdf',
    'Content-Disposition': `attachment; filename="${safeName}"`,
    ...SECURITY_HEADERS,
  };
  if (correlationId) {
    headers['X-Correlation-ID'] = correlationId;
  }
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Response(copy.buffer, { status: 200, headers });
}

export function errorResponse(
  status: number,
  code: string,
  message: string,
  correlationId: string,
  extraHeaders: Record<string, string> = {},
): Response {
  return jsonResponse({ ok: false, code, message }, status, correlationId, extraHeaders);
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_PATTERN.test(value.trim());
}

export async function parseJsonBody<T extends Record<string, unknown>>(
  request: Request,
  maxBytes = 65536,
): Promise<{ ok: true; data: T } | { ok: false; status: number; code: string; message: string }> {
  const contentType = request.headers.get('content-type') || '';
  if (contentType && !contentType.toLowerCase().includes('application/json')) {
    return {
      ok: false,
      status: 415,
      code: 'UNSUPPORTED_MEDIA_TYPE',
      message: 'Content-Type must be application/json.',
    };
  }

  const tooLarge = () => ({
    ok: false as const, status: 413, code: 'PAYLOAD_TOO_LARGE', message: 'Request payload exceeds size limit.',
  });
  if (Number(request.headers.get('content-length')) > maxBytes) return tooLarge();
  const reader = request.body?.getReader();
  if (!reader) return { ok: false, status: 400, code: 'INVALID_JSON', message: 'Invalid JSON request body.' };
  const data = new Uint8Array(maxBytes);
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (length + value.byteLength > maxBytes) {
        void reader.cancel().catch(() => undefined);
        return tooLarge();
      }
      data.set(value, length);
      length += value.byteLength;
    }
  } catch {
    return { ok: false, status: 400, code: 'INVALID_BODY', message: 'Unable to read request body.' };
  } finally {
    reader.releaseLock();
  }

  try {
    const parsed = JSON.parse(new TextDecoder().decode(data.subarray(0, length))) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, status: 400, code: 'INVALID_JSON', message: 'Request body must be a JSON object.' };
    }
    return { ok: true, data: parsed as T };
  } catch {
    return { ok: false, status: 400, code: 'INVALID_JSON', message: 'Invalid JSON request body.' };
  }
}

export function cleanSingleLine(value: unknown, maxLen: number): string {
  return sanitizeSingleLine(value, maxLen);
}

export function cleanMultiLine(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  let cleaned = '';
  for (const ch of value) {
    const code = ch.charCodeAt(0);
    if (code >= 32 || code === 9 || code === 10 || code === 13) {
      if (code !== 127) cleaned += ch;
    }
  }
  return cleaned.trim().slice(0, maxLen);
}

export function getPaginationParams(urlStr: string): { limit: number; offset: number } {
  try {
    const url = new URL(urlStr);
    const limitRaw = Number(url.searchParams.get('limit') || '25');
    const offsetRaw = Number(url.searchParams.get('offset') || '0');
    const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(Math.trunc(limitRaw), 1), 100) : 25;
    const offset = Number.isFinite(offsetRaw) ? Math.max(Math.trunc(offsetRaw), 0) : 0;
    return { limit, offset };
  } catch {
    return { limit: 25, offset: 0 };
  }
}
