const publicNames = new Set([
  'VITE_SITE_URL', 'VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY',
  'VITE_CONTACT_ENDPOINT', 'VITE_QUOTE_ENDPOINT', 'VITE_PUBLIC_CONTACT_EMAIL',
  'VITE_PUBLIC_CONTACT_EMAIL_APPROVED',
  'VITE_SOCIAL_GITHUB', 'VITE_SOCIAL_LINKEDIN', 'VITE_SOCIAL_X',
]);

export function assertPublicBuildEnv(env: Record<string, string>, allowLoopback = false): void {
  const unknown = Object.keys(env).filter((name) => name.startsWith('VITE_') && !publicNames.has(name));
  if (unknown.length) throw new Error(`Unexpected browser environment names: ${unknown.sort().join(', ')}`);
  if (env.VITE_PUBLIC_CONTACT_EMAIL_APPROVED === 'true' &&
    !/^[A-Za-z0-9_+.-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(env.VITE_PUBLIC_CONTACT_EMAIL?.trim() || '')) {
    throw new Error('VITE_PUBLIC_CONTACT_EMAIL_APPROVED requires a valid public email address.');
  }
  const url = env.VITE_SUPABASE_URL?.trim();
  const key = env.VITE_SUPABASE_ANON_KEY?.trim();
  if (!url && !key) return;
  if (!url || !key) throw new Error('VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY must be configured together.');

  let endpoint: URL;
  try { endpoint = new URL(url); } catch { throw new Error('VITE_SUPABASE_URL must be a valid URL.'); }
  const loopback = allowLoopback && endpoint.protocol === 'http:' && endpoint.hostname === '127.0.0.1';
  if ((!loopback && endpoint.protocol !== 'https:') || endpoint.username || endpoint.password ||
    endpoint.pathname !== '/' || endpoint.search || endpoint.hash) {
    throw new Error('VITE_SUPABASE_URL must be an HTTPS origin.');
  }
  if (/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) return;

  let role: unknown;
  try {
    const segments = key.split('.');
    if (segments.length === 3 && segments.every((part) => /^[A-Za-z0-9_-]+$/.test(part))) {
      role = JSON.parse(Buffer.from(segments[1], 'base64url').toString('utf8'))?.role;
    }
  } catch { /* Reject invalid legacy keys without printing their contents. */ }
  if (role !== 'anon') {
    throw new Error('VITE_SUPABASE_ANON_KEY must contain a publishable key or a legacy anon-role key.');
  }
}
