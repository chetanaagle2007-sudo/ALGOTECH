const SAFE_CLIENT_REDIRECT = /^\/client\/(?:dashboard|profile|messages|proposals|projects|invoices|notifications|trust)(?:[?#][^\r\n]*)?$/;
const SAFE_ADMIN_REDIRECT = /^\/admin\/(?:dashboard|clients|enquiries|messages|proposals|projects|invoices|payments|settings|notifications)(?:[?#][^\r\n]*)?$/;

/**
 * Safely maps Supabase OAuth or password-recovery callback errors in URL search/hash
 * into neutral user-facing copy without echoing raw untrusted strings.
 */
export function parseOAuthCallbackError(search: string, hash: string): string | null {
  const cleanHash = hash.startsWith('#') ? hash.slice(1) : hash;
  const searchParams = new URLSearchParams(search);
  const hashParams = new URLSearchParams(cleanHash);
  const code = (hashParams.get('error_code') || searchParams.get('error_code') || hashParams.get('error') || searchParams.get('error') || '')
    .trim()
    .toLowerCase();
  if (!code) return null;

  switch (code) {
    case 'access_denied':
      return 'Sign-in was cancelled or denied before completion. You can try again or use email and password.';
    case 'otp_expired':
    case 'flow_state_expired':
      return 'That verification or recovery link has expired. Request a new link to continue.';
    case 'bad_oauth_callback':
    case 'bad_oauth_state':
      return 'The authentication callback could not be verified. Start the sign-in flow again.';
    case 'provider_disabled':
    case 'unsupported_provider':
      return 'This sign-in provider is not enabled yet. Please sign in with email and password.';
    default:
      return 'Authentication could not be completed. Please try again or contact ALGOTECH support.';
  }
}

export interface PasswordPolicyResult {
  valid: boolean;
  minLengthOk: boolean;
  matchesConfirm: boolean;
  error: string | null;
}

/**
 * Validates portal password policy aligned with hosted Supabase Auth (minimum 8 characters).
 */
export function validatePasswordPolicy(password: string, confirmPassword?: string): PasswordPolicyResult {
  const minLengthOk = password.length >= 8;
  const matchesConfirm = confirmPassword === undefined ? true : password === confirmPassword;
  if (!minLengthOk) {
    return {
      valid: false,
      minLengthOk: false,
      matchesConfirm,
      error: 'Password must be at least 8 characters long.',
    };
  }
  if (!matchesConfirm) {
    return {
      valid: false,
      minLengthOk: true,
      matchesConfirm: false,
      error: 'Passwords do not match. Re-enter both fields identically.',
    };
  }
  return { valid: true, minLengthOk: true, matchesConfirm: true, error: null };
}

/**
 * Prevents open redirects after authentication by permitting only known internal portal routes.
 */
export function resolveSafeAuthRedirect(requested: unknown, fallback = '/workspace'): string {
  if (typeof requested !== 'string') return fallback;
  const trimmed = requested.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return fallback;
  if (SAFE_CLIENT_REDIRECT.test(trimmed) || SAFE_ADMIN_REDIRECT.test(trimmed)) return trimmed;
  return fallback;
}

/**
 * Reads Supabase Auth public settings to determine whether Google OAuth is actually enabled.
 * Fails closed to `false` on any network error, timeout, or unexpected response.
 */
export async function fetchGoogleOAuthEnabled(
  supabaseUrl: string,
  anonKey: string,
  fetchImpl: typeof fetch = globalThis.fetch,
): Promise<boolean> {
  const cleanUrl = supabaseUrl.trim().replace(/\/+$/, '');
  const cleanKey = anonKey.trim();
  if (!cleanUrl || !cleanKey) return false;
  try {
    const res = await fetchImpl(`${cleanUrl}/auth/v1/settings`, {
      method: 'GET',
      headers: { apikey: cleanKey },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return false;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return false;
    const data = (await res.json()) as { external?: { google?: unknown } };
    return data?.external?.google === true;
  } catch {
    return false;
  }
}
