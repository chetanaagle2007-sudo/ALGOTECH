import { getAccessToken } from './supabaseClient';
import { MAX_PROJECT_DOCUMENT_BYTES } from '../../shared/platform';

export interface ApiResult<T> {
  ok: boolean;
  status: number;
  code?: string;
  message?: string;
  correlationId?: string;
  data?: T;
}

function isPlatformApiPath(path: string): boolean {
  if (!path.startsWith('/api/')) return false;
  return new URL(path, 'https://portal.invalid').pathname.startsWith('/api/');
}

export async function apiFetch<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH';
    body?: unknown;
    requireAuthHeader?: boolean;
  } = {},
): Promise<ApiResult<T>> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  try {
    if (!isPlatformApiPath(path)) {
      return { ok: false, status: 0, code: 'INVALID_API_PATH', message: 'The requested workspace operation is unavailable.' };
    }
    if (options.requireAuthHeader !== false) {
      const token = await getAccessToken();
      if (token) headers.Authorization = `Bearer ${token}`;
    }
    const response = await fetch(path, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      redirect: 'error',
      cache: 'no-store',
    });

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        ok: false,
        status: response.status,
        code: 'BACKEND_UNAVAILABLE',
        message:
          'Cloudflare Pages backend function did not respond with JSON. Run locally via Wrangler/Vite middleware or deploy to Cloudflare Pages.',
      };
    }

    const parsed = (await response.json()) as {
      ok?: boolean;
      code?: string;
      message?: string;
      correlationId?: string;
    } & T;

    if (!response.ok || parsed.ok === false) {
      return {
        ok: false,
        status: response.status,
        code: parsed.code,
        message: parsed.message || 'Request could not be completed.',
        correlationId: parsed.correlationId,
      };
    }

    return {
      ok: true,
      status: response.status,
      correlationId: parsed.correlationId,
      data: parsed,
    };
  } catch {
    return {
      ok: false,
      status: 0,
      code: 'NETWORK_ERROR',
      message: 'Network error while communicating with ALGOTECH servers.',
    };
  }
}

export async function downloadAuthorizedPdf(path: string, fallbackFileName: string): Promise<string | null> {
  try {
    if (!isPlatformApiPath(path)) return 'Unable to authorize PDF download.';
    const token = await getAccessToken();
    if (!token) return 'Sign in to download the PDF.';
    const res = await fetch(path, { method: 'GET', redirect: 'error', cache: 'no-store',
      headers: { Accept: 'application/pdf', Authorization: `Bearer ${token}` } });
    if (!res.ok || !(res.headers.get('content-type') || '').includes('application/pdf')) {
      return 'Unable to generate or authorize PDF download right now.';
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fallbackFileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    return null;
  } catch {
    return 'Network error while downloading PDF document.';
  }
}

export async function downloadProjectDocument(projectId: string, documentId: string, version?: number): Promise<string | null> {
  const failureMessage = 'Unable to download the document.';
  try {
    const token = await getAccessToken();
    if (!token) return 'Sign in to download the document.';

    const response = await fetch(`/api/projects/${encodeURIComponent(projectId)}/documents`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ documentId, version }),
      cache: 'no-store',
      redirect: 'error',
    });
    const fileName = /^attachment; filename="([A-Za-z0-9._-]{1,100})"$/
      .exec(response.headers.get('Content-Disposition') ?? '')?.[1];
    if (!response.ok || !fileName || !response.body) {
      await response.body?.cancel();
      return failureMessage;
    }

    // Browser navigation cannot attach our bearer header. Collect a bounded
    // file from the authenticated response before handing it to the browser.
    const reader = response.body.getReader();
    const bytes = new Uint8Array(MAX_PROJECT_DOCUMENT_BYTES);
    let size = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (size + value.byteLength > bytes.byteLength) {
          await reader.cancel();
          return failureMessage;
        }
        bytes.set(value, size);
        size += value.byteLength;
      }
    } finally {
      reader.releaseLock();
    }

    if (size === 0) return failureMessage;
    const url = URL.createObjectURL(new Blob([bytes.subarray(0, size)]));
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    return null;
  } catch {
    return failureMessage;
  }
}
