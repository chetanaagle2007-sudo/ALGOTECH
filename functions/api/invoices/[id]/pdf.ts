import { buildInvoicePdfBytes } from '../../../../shared/pdfDocument.ts';
import {
  errorResponse,
  generateCorrelationId,
  isUuid,
  pdfResponse,
} from '../../../_lib/http.ts';
import {
  requireAuth,
  type PlatformEnv,
  type PlatformTestContext,
} from '../../../_lib/supabase.ts';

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

  const invoiceId = context.params?.id;
  if (!isUuid(invoiceId)) {
    return errorResponse(400, 'INVALID_ID', 'Valid invoice ID is required.', correlationId);
  }

  const { data: invoice } = await auth.adminClient
    .from('invoices')
    .select('*')
    .eq('id', invoiceId)
    .maybeSingle<{
      id: string;
      invoice_number: string;
      client_id: string;
      project_id: string | null;
      invoice_kind: string;
      currency: string;
      subtotal_minor: number;
      tax_minor: number;
      total_minor: number;
      paid_minor: number;
      payment_terms: string;
      notes: string;
      tax_label: string;
      due_date: string;
      status: string;
      issued_at: string | null;
      created_at: string;
    }>();

  if (!invoice) {
    return errorResponse(404, 'INVOICE_NOT_FOUND', 'Invoice not found.', correlationId);
  }
  if (auth.actor.role !== 'admin' && (invoice.client_id !== auth.actor.userId || invoice.status === 'draft')) {
    return errorResponse(403, 'FORBIDDEN', 'Unauthorized invoice PDF access.', correlationId);
  }

  // Fail closed on legacy or inconsistent cross-client project links.
  let project: { title: string } | null = null;
  if (invoice.project_id) {
    const { data: linkedProject, error: projectError } = await auth.adminClient
      .from('projects')
      .select('title')
      .eq('id', invoice.project_id)
      .eq('client_id', invoice.client_id)
      .maybeSingle<{ title: string }>();
    if (projectError) {
      return errorResponse(500, 'REFERENCE_VERIFY_FAILED', 'Unable to verify invoice project.', correlationId);
    }
    if (!linkedProject) {
      return errorResponse(409, 'INVOICE_REFERENCE_INVALID', 'Invoice project reference is inconsistent.', correlationId);
    }
    project = linkedProject;
  }

  const [{ data: items, error: itemsError }, { data: payments, error: paymentsError }, { data: client, error: clientError }, { data: settings, error: settingsError }] =
    await Promise.all([
      auth.adminClient
        .from('invoice_items')
        .select('description, quantity, unit_amount_minor, line_total_minor')
        .eq('invoice_id', invoice.id)
        .order('sort_order', { ascending: true }),
      auth.adminClient
        .from('payments')
        .select('receipt_number, provider, status, amount_minor, verified_at')
        .eq('invoice_id', invoice.id)
        .eq('client_id', invoice.client_id)
        .order('created_at', { ascending: false }),
      auth.adminClient
        .from('profiles')
        .select('full_name, email, company_name')
        .eq('id', invoice.client_id)
        .maybeSingle<{ full_name: string; email: string; company_name: string }>(),
      auth.adminClient
        .from('billing_settings')
        .select('business_display_name, tax_registration_label, tax_registration_id')
        .eq('id', 'default')
        .maybeSingle<{
          business_display_name: string;
          tax_registration_label: string;
          tax_registration_id: string;
        }>(),
    ]);

  if (itemsError || paymentsError || clientError || settingsError) {
    return errorResponse(503, 'PDF_DATA_UNAVAILABLE', 'Unable to load the complete document. Please retry.', correlationId);
  }

  const bytes = buildInvoicePdfBytes({
    invoiceNumber: invoice.invoice_number,
    status: invoice.status,
    invoiceKind: invoice.invoice_kind,
    businessName: settings?.business_display_name || 'ALGOTECH',
    taxRegistrationLabel: invoice.tax_label || settings?.tax_registration_label || undefined,
    taxRegistrationId: settings?.tax_registration_id || undefined,
    clientName: client?.full_name || 'Client',
    clientEmail: client?.email || '',
    companyName: client?.company_name || undefined,
    projectTitle: project?.title || undefined,
    currency: invoice.currency,
    subtotalMinor: Number(invoice.subtotal_minor),
    taxMinor: Number(invoice.tax_minor),
    totalMinor: Number(invoice.total_minor),
    paidMinor: Number(invoice.paid_minor),
    dueDate: invoice.due_date,
    issuedAt: invoice.issued_at || invoice.created_at,
    paymentTerms: invoice.payment_terms,
    notes: invoice.notes || undefined,
    items: (items ?? []).map((item) => ({
      description: String(item.description),
      quantity: Number(item.quantity),
      unitAmountMinor: Number(item.unit_amount_minor),
      lineTotalMinor: Number(item.line_total_minor),
    })),
    payments: (payments ?? []).map((p) => ({
      receiptNumber: p.receipt_number ? String(p.receipt_number) : undefined,
      provider: String(p.provider),
      status: String(p.status),
      amountMinor: Number(p.amount_minor),
      verifiedAt: p.verified_at ? String(p.verified_at) : undefined,
    })),
  });

  return pdfResponse(bytes, `${invoice.invoice_number}.pdf`, correlationId);
}
