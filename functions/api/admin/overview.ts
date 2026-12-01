import {
  errorResponse,
  generateCorrelationId,
  jsonResponse,
} from '../../_lib/http.ts';
import {
  requireAuth,
  type PlatformEnv,
  type PlatformTestContext,
} from '../../_lib/supabase.ts';

export async function onRequest(
  context: { request: Request; env: PlatformEnv } & PlatformTestContext,
): Promise<Response> {
  const correlationId = generateCorrelationId();
  if (context.request.method !== 'GET') {
    return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Only GET requests are accepted.', correlationId, {
      Allow: 'GET',
    });
  }

  const auth = await requireAuth(context, correlationId, { requireAdmin: true });
  if (!auth.ok) return auth.response;

  const db = auth.adminClient;
  const [
    enquiriesRes,
    rolesRes,
    convsRes,
    unreadMsgsRes,
    proposalsRes,
    projectsRes,
    milestonesRes,
    invoicesRes,
    paymentsRes,
    auditRes,
  ] = await Promise.all([
    db.from('enquiries').select('id, status'),
    db.from('user_roles').select('user_id, role'),
    db.from('conversations').select('id, status'),
    db.from('messages').select('id').eq('sender_role', 'client').is('read_at', null),
    db.from('proposals').select('id, status'),
    db.from('projects').select('id, status'),
    db.from('project_milestones').select('id, status'),
    db.from('invoices').select('id, status, currency, total_minor, paid_minor, refunded_minor'),
    db.from('payments').select('id, status, currency, amount_minor'),
    db.from('admin_audit_logs').select('id, action, target_type, created_at').order('created_at', { ascending: false }).limit(8),
  ]);

  const enquiries = (enquiriesRes.data ?? []) as Array<{ status: string }>;
  const roles = (rolesRes.data ?? []) as Array<{ role: string }>;
  const convs = (convsRes.data ?? []) as Array<{ status: string }>;
  const proposals = (proposalsRes.data ?? []) as Array<{ status: string }>;
  const projects = (projectsRes.data ?? []) as Array<{ status: string }>;
  const milestones = (milestonesRes.data ?? []) as Array<{ status: string }>;
  const invoices = (invoicesRes.data ?? []) as Array<{
    status: string;
    currency: string;
    total_minor: number;
    paid_minor: number;
  }>;
  const payments = (paymentsRes.data ?? []) as Array<{
    status: string;
    currency: string;
    amount_minor: number;
  }>;

  const confirmedByCurrency: Record<string, number> = {};
  for (const p of payments) {
    if (p.status === 'captured') {
      const curr = String(p.currency || 'INR').toUpperCase();
      confirmedByCurrency[curr] = (confirmedByCurrency[curr] || 0) + Number(p.amount_minor);
    }
  }

  const outstandingByCurrency: Record<string, number> = {};
  for (const inv of invoices) {
    if (['issued', 'partially_paid', 'overdue'].includes(inv.status)) {
      const rem = Math.max(0, Number(inv.total_minor) - Number(inv.paid_minor));
      if (rem > 0) {
        const curr = String(inv.currency || 'INR').toUpperCase();
        outstandingByCurrency[curr] = (outstandingByCurrency[curr] || 0) + rem;
      }
    }
  }

  return jsonResponse(
    {
      ok: true,
      metrics: {
        totalEnquiries: enquiries.length,
        newEnquiries: enquiries.filter((e) => e.status === 'new').length,
        registeredClients: roles.filter((r) => r.role === 'client').length,
        activeConversations: convs.filter((c) => c.status === 'open').length,
        unreadClientMessages: (unreadMsgsRes.data ?? []).length,
        pendingProposals: proposals.filter((p) => ['sent', 'viewed', 'changes_requested'].includes(p.status)).length,
        acceptedProposals: proposals.filter((p) => p.status === 'accepted').length,
        activeProjects: projects.filter((p) => !['Completed', 'Delivered', 'Cancelled'].includes(p.status)).length,
        completedProjects: projects.filter((p) => ['Completed', 'Delivered'].includes(p.status)).length,
        pendingMilestones: milestones.filter((m) => m.status !== 'completed').length,
        pendingInvoices: invoices.filter((i) => ['issued', 'partially_paid', 'overdue'].includes(i.status)).length,
        confirmedPaymentCount: payments.filter((p) => p.status === 'captured').length,
        confirmedByCurrency,
        outstandingByCurrency,
      },
      recentAuditLogs: auditRes.data ?? [],
    },
    200,
    correlationId,
  );
}
