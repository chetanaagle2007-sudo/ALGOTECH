import { formatMinorCurrency, SUPPORTED_CURRENCIES } from '../../../../shared/platform.ts';
import { sendInvoiceNotification } from '../../emailNotifications.ts';
import {
  cleanMultiLine,
  cleanSingleLine,
  errorResponse,
  generateCorrelationId,
  isUuid,
  jsonResponse,
  parseJsonBody,
} from '../../../_lib/http.ts';
import {
  createNotificationRecord,
  recordAdminAuditLog,
  requireAuth,
  type PlatformEnv,
  type PlatformTestContext,
} from '../../../_lib/supabase.ts';

interface InvoiceItemInput {
  description?: unknown;
  quantity?: unknown;
  unitAmountMinor?: unknown;
}

export async function onRequest(
  context: { request: Request; env: PlatformEnv } & PlatformTestContext,
): Promise<Response> {
  const correlationId = generateCorrelationId();
  if (context.request.method !== 'POST') {
    return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Only POST requests are accepted.', correlationId, {
      Allow: 'POST',
    });
  }

  const auth = await requireAuth(context, correlationId, { requireAdmin: true });
  if (!auth.ok) return auth.response;

  const bodyRes = await parseJsonBody<Record<string, unknown>>(context.request, 32768);
  if (!bodyRes.ok) {
    return errorResponse(bodyRes.status, bodyRes.code, bodyRes.message, correlationId);
  }

  const data = bodyRes.data;
  const clientId = data.clientId;
  if (!isUuid(clientId)) {
    return errorResponse(400, 'VALIDATION_ERROR', 'Valid clientId is required.', correlationId);
  }

  const currencyRaw = cleanSingleLine(data.currency, 3).toUpperCase() || 'INR';
  if (!(SUPPORTED_CURRENCIES as readonly string[]).includes(currencyRaw)) {
    return errorResponse(400, 'VALIDATION_ERROR', 'Unsupported currency code.', correlationId);
  }

  const invoiceKind = cleanSingleLine(data.invoiceKind, 20) || 'advance';
  if (!['advance', 'milestone', 'balance', 'full'].includes(invoiceKind)) {
    return errorResponse(400, 'VALIDATION_ERROR', 'Unsupported invoiceKind.', correlationId);
  }

  const rawItems = Array.isArray(data.items) ? (data.items as InvoiceItemInput[]) : [];
  if (rawItems.length === 0) {
    return errorResponse(400, 'VALIDATION_ERROR', 'At least one invoice line item is required.', correlationId);
  }

  const normalizedItems = rawItems.slice(0, 40).map((item, idx) => {
    const quantity = Math.max(1, Math.trunc(Number(item.quantity ?? 1)));
    const unitAmountMinor = Math.max(0, Math.trunc(Number(item.unitAmountMinor ?? 0)));
    return {
      sort_order: idx,
      description: cleanSingleLine(item.description, 200) || `Service Item ${idx + 1}`,
      quantity,
      unit_amount_minor: unitAmountMinor,
      line_total_minor: quantity * unitAmountMinor,
    };
  });

  const subtotalMinor = normalizedItems.reduce((sum, item) => sum + item.line_total_minor, 0);
  if (subtotalMinor <= 0) {
    return errorResponse(400, 'VALIDATION_ERROR', 'Invoice total must be greater than zero.', correlationId);
  }

  const { data: settings } = await auth.adminClient
    .from('billing_settings')
    .select('default_tax_rate_bps, tax_registration_label, default_payment_terms')
    .eq('id', 'default')
    .maybeSingle<{
      default_tax_rate_bps: number;
      tax_registration_label: string;
      default_payment_terms: string;
    }>();

  const taxRateBps =
    data.taxRateBps != null
      ? Math.min(5000, Math.max(0, Math.trunc(Number(data.taxRateBps))))
      : Number(settings?.default_tax_rate_bps ?? 0);
  const taxMinor = Math.round((subtotalMinor * taxRateBps) / 10000);
  const totalMinor = subtotalMinor + taxMinor;

  const dueDate =
    typeof data.dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.dueDate)
      ? data.dueDate
      : new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10);

  const invoiceNumber = `ALG-${new Date().getUTCFullYear()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;

  const { data: invoice, error: insertErr } = await auth.adminClient
    .from('invoices')
    .insert({
      invoice_number: invoiceNumber,
      client_id: clientId,
      project_id: isUuid(data.projectId) ? data.projectId : null,
      proposal_id: isUuid(data.proposalId) ? data.proposalId : null,
      created_by: auth.actor.userId,
      invoice_kind: invoiceKind,
      currency: currencyRaw,
      subtotal_minor: subtotalMinor,
      tax_rate_bps: taxRateBps,
      tax_minor: taxMinor,
      total_minor: totalMinor,
      payment_terms:
        cleanMultiLine(data.paymentTerms, 1000) ||
        settings?.default_payment_terms ||
        'Payment due within 7 calendar days.',
      notes: cleanMultiLine(data.notes, 1500),
      tax_label: cleanSingleLine(data.taxLabel, 60) || settings?.tax_registration_label || '',
      due_date: dueDate,
      status: 'issued',
    })
    .select('*')
    .single();

  if (insertErr || !invoice) {
    return errorResponse(500, 'INVOICE_CREATE_FAILED', 'Unable to create invoice.', correlationId);
  }

  const invoiceId = String((invoice as { id: string }).id);
  await auth.adminClient.from('invoice_items').insert(
    normalizedItems.map((item) => ({
      ...item,
      invoice_id: invoiceId,
    })),
  );

  await recordAdminAuditLog(auth.adminClient, {
    actorUserId: auth.actor.userId,
    action: 'invoice_issued',
    targetType: 'invoice',
    targetId: invoiceId,
    metadata: { invoiceNumber, totalMinor, currency: currencyRaw },
  });

  await createNotificationRecord(auth.adminClient, {
    userId: clientId,
    type: 'invoice_issued',
    title: `New Invoice ${invoiceNumber}`,
    body: `Amount due: ${formatMinorCurrency(totalMinor, currencyRaw)} (Due ${dueDate}).`,
    linkPath: '/client/invoices',
    entityType: 'invoice',
    entityId: invoiceId,
  });

  const { data: client } = await auth.adminClient
    .from('profiles')
    .select('email, full_name')
    .eq('id', clientId)
    .maybeSingle<{ email: string; full_name: string }>();

  if (client?.email) {
    const portalBase = context.env.PUBLIC_PORTAL_URL || 'https://algotech-website.pages.dev';
    await sendInvoiceNotification({
      env: context.env,
      recipientEmail: client.email,
      recipientName: client.full_name || 'Client',
      invoiceNumber,
      amountFormatted: formatMinorCurrency(totalMinor, currencyRaw),
      dueDate,
      portalUrl: `${portalBase}/client/invoices`,
      correlationId,
    });
  }

  return jsonResponse({ ok: true, invoice }, 201, correlationId);
}
