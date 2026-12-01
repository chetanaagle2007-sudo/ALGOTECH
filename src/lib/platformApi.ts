import { getAccessToken } from './supabaseClient';

export interface ApiResult<T> {
  ok: boolean;
  status: number;
  code?: string;
  message?: string;
  correlationId?: string;
  data?: T;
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
  if (options.requireAuthHeader !== false) {
    const token = await getAccessToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  try {
    const response = await fetch(path, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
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
  const token = await getAccessToken();
  const headers: Record<string, string> = { Accept: 'application/pdf' };
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const res = await fetch(path, { method: 'GET', headers });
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
