import {
  errorResponse,
  generateCorrelationId,
  isUuid,
  jsonResponse,
} from '../../_lib/http.ts';
import {
  requireAuth,
  type PlatformEnv,
  type PlatformTestContext,
} from '../../_lib/supabase.ts';

export async function onRequest(
  context: {
    request: Request;
    env: PlatformEnv;
    params?: { id?: string };
  } & PlatformTestContext,
): Promise<Response> {
  const correlationId = generateCorrelationId();
  if (context.request.method !== 'GET') {
    return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Only GET requests are accepted.', correlationId, {
      Allow: 'GET',
    });
  }

  const auth = await requireAuth(context, correlationId);
  if (!auth.ok) return auth.response;

  const paymentId = context.params?.id;
  if (!isUuid(paymentId)) {
    return errorResponse(400, 'INVALID_ID', 'Valid payment ID is required.', correlationId);
  }

  const { data: payment } = await auth.adminClient
    .from('payments')
    .select('*')
    .eq('id', paymentId)
    .maybeSingle<{ id: string; client_id: string }>();

  if (!payment) {
    return errorResponse(404, 'PAYMENT_NOT_FOUND', 'Payment record not found.', correlationId);
  }
  if (auth.actor.role !== 'admin' && payment.client_id !== auth.actor.userId) {
    return errorResponse(403, 'FORBIDDEN', 'Unauthorized payment record access.', correlationId);
  }

  return jsonResponse({ ok: true, payment }, 200, correlationId);
}
