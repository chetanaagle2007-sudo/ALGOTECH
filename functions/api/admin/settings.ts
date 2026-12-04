import { isSafeEmailAddress, stripWrappingQuotes } from '../emailService.ts';
import { outboundPaused } from '../../_lib/outbound.ts';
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
        outboundPaused: outboundPaused(context.env),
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
    const bps = b.defaultTaxRateBps;
    if (typeof bps !== 'number' || !Number.isInteger(bps) || bps < 0 || bps > 5000) {
      return errorResponse(400, 'INVALID_TAX_RATE', 'Tax rate must be a whole number from 0 to 5000 basis points.', correlationId);
    }
    updates.default_tax_rate_bps = bps;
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
    const email = b.supportEmail.trim();
    if (email && (email.length > 160 || /[\r\n]/.test(b.supportEmail) || !isSafeEmailAddress(email))) {
      return errorResponse(400, 'INVALID_SUPPORT_EMAIL', 'A valid support email is required.', correlationId);
    }
    updates.support_email = email;
  }

  if (Object.keys(updates).length === 0) {
    return errorResponse(400, 'NO_CHANGES', 'No valid settings fields provided.', correlationId);
  }

  const { data: updated, error: updateErr } = await auth.adminClient.rpc('update_billing_settings', {
    p_actor_id: auth.actor.userId, p_changes: updates,
  });
  if (updateErr || !updated) {
    return errorResponse(500, 'SETTINGS_SAVE_FAILED', 'Unable to save settings.', correlationId);
  }

  return jsonResponse({ ok: true, settings: updated }, 200, correlationId);
}
