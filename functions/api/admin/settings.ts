import { stripWrappingQuotes } from '../emailService.ts';
import {
  cleanMultiLine,
  cleanSingleLine,
  errorResponse,
  generateCorrelationId,
  jsonResponse,
  parseJsonBody,
} from '../../_lib/http.ts';
import { hasRazorpayCheckoutConfig } from '../../_lib/razorpay.ts';
import {
  hasSupabaseServerConfig,
  recordAdminAuditLog,
  requireAuth,
  type PlatformEnv,
  type PlatformTestContext,
} from '../../_lib/supabase.ts';

export async function onRequest(
  context: { request: Request; env: PlatformEnv } & PlatformTestContext,
): Promise<Response> {
  const correlationId = generateCorrelationId();
  const method = context.request.method;
  if (method !== 'GET' && method !== 'PATCH') {
    return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Only GET and PATCH are accepted.', correlationId, {
      Allow: 'GET, PATCH',
    });
  }

  const auth = await requireAuth(context, correlationId, { requireAdmin: true });
  if (!auth.ok) return auth.response;

  if (method === 'GET') {
    const { data: settings, error } = await auth.adminClient
      .from('billing_settings')
      .select('*')
      .eq('id', 'default')
      .maybeSingle();

    if (error) {
      return errorResponse(500, 'SETTINGS_LOAD_FAILED', 'Unable to load billing and platform settings.', correlationId);
    }

    return jsonResponse(
      {
        ok: true,
        settings: settings ?? null,
        integrations: {
          brevoConfigured: Boolean(
            stripWrappingQuotes(context.env.BREVO_API_KEY) &&
              stripWrappingQuotes(context.env.CONTACT_SENDER_EMAIL),
          ),
          supabaseConfigured: hasSupabaseServerConfig(context.env),
          razorpayCheckoutConfigured: hasRazorpayCheckoutConfig(context.env),
          razorpayWebhookConfigured: Boolean(stripWrappingQuotes(context.env.RAZORPAY_WEBHOOK_SECRET)),
        },
      },
      200,
      correlationId,
    );
  }

  const bodyRes = await parseJsonBody<Record<string, unknown>>(context.request, 16384);
  if (!bodyRes.ok) {
    return errorResponse(bodyRes.status, bodyRes.code, bodyRes.message, correlationId);
  }

  const b = bodyRes.data;
  const updates: Record<string, unknown> = {};

  if (typeof b.businessDisplayName === 'string' && cleanSingleLine(b.businessDisplayName, 120)) {
    updates.business_display_name = cleanSingleLine(b.businessDisplayName, 120);
  }
  if (typeof b.taxRegistrationLabel === 'string') {
    updates.tax_registration_label = cleanSingleLine(b.taxRegistrationLabel, 60);
  }
  if (typeof b.taxRegistrationId === 'string') {
    updates.tax_registration_id = cleanSingleLine(b.taxRegistrationId, 80);
  }
  if (b.defaultTaxRateBps != null) {
    const bps = Math.trunc(Number(b.defaultTaxRateBps));
    if (Number.isInteger(bps) && bps >= 0 && bps <= 5000) {
      updates.default_tax_rate_bps = bps;
    }
  }
  if (typeof b.defaultPaymentTerms === 'string') {
    updates.default_payment_terms = cleanMultiLine(b.defaultPaymentTerms, 1000);
  }
  if (typeof b.cancellationPolicy === 'string') {
    updates.cancellation_policy = cleanMultiLine(b.cancellationPolicy, 3000);
  }
  if (typeof b.refundPolicy === 'string') {
    updates.refund_policy = cleanMultiLine(b.refundPolicy, 3000);
  }
  if (typeof b.ipOwnershipTerms === 'string') {
    updates.ip_ownership_terms = cleanMultiLine(b.ipOwnershipTerms, 3000);
  }
  if (typeof b.confidentialityTerms === 'string') {
    updates.confidentiality_terms = cleanMultiLine(b.confidentialityTerms, 3000);
  }
  if (typeof b.supportEmail === 'string') {
    updates.support_email = cleanSingleLine(b.supportEmail, 160);
  }

  if (Object.keys(updates).length === 0) {
    return errorResponse(400, 'NO_CHANGES', 'No valid settings fields provided.', correlationId);
  }

  const { data: updated, error: updateErr } = await auth.adminClient
    .from('billing_settings')
    .upsert({ id: 'default', ...updates }, { onConflict: 'id' })
    .select('*')
    .single();

  if (updateErr || !updated) {
    return errorResponse(500, 'SETTINGS_SAVE_FAILED', 'Unable to save settings.', correlationId);
  }

  await recordAdminAuditLog(auth.adminClient, {
    actorUserId: auth.actor.userId,
    action: 'billing_settings_updated',
    targetType: 'billing_settings',
    metadata: updates,
  });

  return jsonResponse({ ok: true, settings: updated }, 200, correlationId);
}
