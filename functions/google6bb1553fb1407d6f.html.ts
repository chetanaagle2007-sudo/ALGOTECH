export const GOOGLE_SITE_VERIFICATION_CONTENT =
  'google-site-verification: google6bb1553fb1407d6f.html';

const VERIFICATION_HEADERS: Record<string, string> = {
  'Content-Type': 'text/html; charset=utf-8',
  'Cache-Control': 'public, max-age=3600',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
};

export function onRequest({ request }: { request: Request }): Response {
  if (request.method === 'GET') {
    return new Response(GOOGLE_SITE_VERIFICATION_CONTENT, {
      status: 200,
      headers: VERIFICATION_HEADERS,
    });
  }

  if (request.method === 'HEAD') {
    return new Response(null, {
      status: 200,
      headers: VERIFICATION_HEADERS,
    });
  }

  return new Response('Method Not Allowed', {
    status: 405,
    headers: {
      ...VERIFICATION_HEADERS,
      'Content-Type': 'text/plain; charset=utf-8',
      Allow: 'GET, HEAD',
    },
  });
}
