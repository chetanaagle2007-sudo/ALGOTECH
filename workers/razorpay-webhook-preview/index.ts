import { onRequest as handleRazorpayWebhook } from '../../functions/api/webhooks/razorpay.ts';
import type { PlatformEnv } from '../../functions/_lib/supabase.ts';

const WEBHOOK_PATH = '/api/webhooks/razorpay';

function notFoundResponse(): Response {
  return new Response(
    JSON.stringify({ ok: false, code: 'NOT_FOUND', error: 'Not found.' }),
    {
      status: 404,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'no-referrer',
      },
    },
  );
}

export default {
  async fetch(request: Request, env: PlatformEnv): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname !== WEBHOOK_PATH) {
      return notFoundResponse();
    }
    return handleRazorpayWebhook({ request, env });
  },
};
