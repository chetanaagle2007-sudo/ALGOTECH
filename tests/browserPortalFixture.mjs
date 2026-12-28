const ids = {
  client: 'aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa', admin: 'aaaaaaaa-2222-4222-8222-aaaaaaaaaaaa',
  project: 'aaaaaaaa-3333-4333-8333-aaaaaaaaaaaa', proposal: 'aaaaaaaa-4444-4444-8444-aaaaaaaaaaaa',
  invoice: 'aaaaaaaa-5555-4555-8555-aaaaaaaaaaaa', notification: 'aaaaaaaa-6666-4666-8666-aaaaaaaaaaaa',
  conversation: 'aaaaaaaa-7777-4777-8777-aaaaaaaaaaaa', document: 'aaaaaaaa-8888-4888-8888-aaaaaaaaaaaa',
  reservation: 'aaaaaaaa-9999-4999-8999-aaaaaaaaaaaa',
};
const now = '2026-10-01T10:30:00.000Z';
const project = { id: ids.project, title: 'Fixture delivery workspace', client_id: ids.client, progressPercent: 50,
  status: 'In Progress', overview: 'Synthetic project overview.', description: 'Synthetic work plan and delivery fixture.', service_type: 'Web Application' };
const proposal = { id: ids.proposal, client_id: ids.client, title: 'Fixture proposal', status: 'sent',
  current_version: 1, currency: 'INR', total_minor: 45000, subtotal_minor: 45000, discount_minor: 0, tax_minor: 0,
  advance_amount_minor: 12000, estimated_delivery: 'Four weeks', deliverables: ['Fixture handoff'], technologies: ['React'],
  overview: 'Fixture proposal overview.', scope_of_work: 'Synthetic scope for the local interface test.', payment_terms: 'Fixture terms', created_at: now };
const invoice = { id: ids.invoice, client_id: ids.client, invoice_number: 'FIXTURE-INV-2026', invoice_kind: 'advance',
  currency: 'INR', total_minor: 12000, paid_minor: 0, refunded_minor: 0, due_date: '2026-11-01', status: 'issued' };
const document = { id: ids.document, title: 'Fixture delivery specification', category: 'specification', current_version: 2,
  access_mode: 'restricted', folder_id: null, size_bytes: 13, mime_type: 'application/pdf' };
const workPlan = { project, documents: [document],
  milestones: [{ id: 'fixture-milestone', title: 'Fixture design review', due_date: '2026-11-01',
    deliverable: 'Review package', description: 'Synthetic milestone description.', status: 'in_progress' }],
  tasks: [{ id: 'fixture-task', title: 'Fixture mobile review', description: 'Prepare test views.', status: 'todo', client_visible: true }],
  feedback: [{ id: 'fixture-feedback', comment: 'Synthetic feedback on the work plan.', created_at: now }],
  activity: [{ id: 'fixture-activity', actor_role: 'admin', summary: 'Fixture design review started.', created_at: now }],
};
const overview = { metrics: {
  totalEnquiries: 1, newEnquiries: 1, registeredClients: 1, activeConversations: 1, unreadClientMessages: 1,
  pendingProposals: 1, acceptedProposals: 0, activeProjects: 1, completedProjects: 0, pendingMilestones: 1,
  pendingInvoices: 1, confirmedPaymentCount: 0, confirmedByCurrency: {}, outstandingByCurrency: { INR: 12000 },
}, recentAuditLogs: [{ id: 'fixture-audit', action: 'project_created', target_type: 'project', created_at: now }] };
const settings = { business_display_name: 'ALGOTECH Fixture', tax_registration_label: 'GST', tax_registration_id: '',
  default_tax_rate_bps: 0, default_payment_terms: 'Fixture payment terms', cancellation_policy: 'Fixture cancellation policy',
  refund_policy: 'Fixture refunds', ip_ownership_terms: 'Fixture IP terms', confidentiality_terms: 'Fixture NDA',
  support_email: 'support@example.invalid' };

function profile(role) {
  return { id: ids[role], full_name: role === 'admin' ? 'Fixture Administrator' : 'Fixture Client',
    email: `${role}@example.invalid`, company_name: 'Synthetic workspace', phone: '', country: 'India', timezone: 'UTC' };
}

export function portalFixture(base) {
  const requested = [];
  const unknown = [];
  const state = { fail: null, notificationRead: false };
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const sessions = Object.fromEntries(['client', 'admin'].map((role) => {
    const user = { ...profile(role), aud: 'authenticated', role: 'authenticated', email_confirmed_at: now,
      user_metadata: {}, app_metadata: {}, created_at: now };
    return [role, { user, expires_at: exp, expires_in: 3600, token_type: 'bearer', refresh_token: `fixture-${role}`,
      access_token: `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ sub: user.id, exp })}.fixture` }];
  }));
  const initialization = `(() => {
    if (location.origin !== ${JSON.stringify(base)}) return;
    const forced = new URL(location.href).searchParams.get('fixtureRole');
    const role = forced || (location.pathname.startsWith('/admin') ? 'admin' : 'client');
    const session = ${JSON.stringify(sessions)}[role];
    if (session) localStorage.setItem('sb-127-auth-token', JSON.stringify(session));
    else localStorage.removeItem('sb-127-auth-token');
  })()`;

  async function handle(request, response, url) {
    const { pathname: route, searchParams: query } = url;
    if (!route.startsWith('/api/') && !route.startsWith('/auth/v1/')) return false;
    const role = Object.keys(sessions).find((key) => request.headers.authorization === `Bearer ${sessions[key].access_token}`);
    const send = (status, payload) => { response.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(payload)); return true; };
    if (!role || (route.startsWith('/api/admin/') && role !== 'admin')) return send(403, { ok: false, message: 'Fixture access denied.' });
    if (route === '/auth/v1/user' && request.method === 'PUT') {
      let body = '';
      for await (const chunk of request) body += chunk.toString();
      const { current_password, password } = JSON.parse(body);
      state.passwordUpdate = current_password === 'fixture-current' && password === 'fixture-replacement';
      return state.passwordUpdate ? send(200, sessions[role].user) : send(400, { code: 'validation_failed' });
    }
    if (route === '/auth/v1/user') return send(200, sessions[role].user);
    if (route === '/auth/v1/logout') return send(200, {});
    if (state.fail === route) return send(503, { ok: false, message: 'Fixture service temporarily unavailable.' });
    if (route === '/api/admin/enquiries' && query.get('view') === 'email-outbox') {
      return send(200, { deliveries: [{ enquiry_id: 'fixture-enquiry', queued_at: now, attempts: 1,
        claimed_at: null, next_attempt_at: null, review_required: true, accepted_at: null }] });
    }
    if (request.method !== 'GET') {
      let body = '';
      for await (const chunk of request) body += chunk.toString();
      requested.push({ route, method: request.method, body: body ? JSON.parse(body) : null });
      if (route === '/api/admin/payments') state.reconciled = true;
      if (route.startsWith('/api/notifications/') && route.endsWith('/read')) state.notificationRead = true;
      return send(200, { ok: true, conversationId: ids.conversation });
    }
    const notification = { id: ids.notification, title: 'Fixture notification', body: 'Synthetic update',
      type: 'project_update', created_at: now, read_at: state.notificationRead ? now : null, link_path: `/${role}/projects` };
    const client = profile('client');
    const routes = {
      '/api/client/profile': { profile: profile(role), role },
      '/api/client/enquiries': { total: 1, enquiries: [] },
      '/api/client/nda': { agreements: [], policies: settings },
      '/api/admin/overview': overview,
      '/api/admin/clients': { clients: [{ ...client, role: 'client', created_at: now }] },
      '/api/admin/enquiries': { total: 51, enquiries: [{ id: 'fixture-enquiry', client_id: ids.client, full_name: client.full_name,
        form_type: 'quote', email: client.email, subject_or_title: query.get('offset') === '50' ? 'Fixture second page' : 'Fixture enquiry',
        details: 'Synthetic enquiry for interface QA.', status: 'converted' }] },
      '/api/admin/settings': { settings, integrations: { brevoConfigured: false, supabaseConfigured: true }, outboundPaused: true },
      '/api/admin/audit-logs': { logs: overview.recentAuditLogs },
      '/api/admin/payments': { payments: state.reconciled ? [{ id: 'fixture-reconciled', receipt_number: 'Fixture recovery receipt', amount_minor: 12000, currency: 'INR', status: 'captured' }] : [],
        events: [], refunds: [], razorpayConfigured: false, webhookConfigured: false,
        reservations: state.reconciled ? [] : [{ id: ids.reservation, invoice_id: ids.invoice, provider_order_id: null, currency: 'INR', amount_minor: 12000, status: 'pending' }] },
      '/api/invoices': { invoices: [invoice], razorpayConfigured: false },
      '/api/projects': { projects: [project], total: 1 },
      [`/api/projects/${ids.project}`]: workPlan,
      [`/api/projects/${ids.project}/documents`]: query.has('history')
        ? { versions: [{ version_number: 1, size_bytes: 13, mime_type: 'application/pdf', created_at: now }] }
        : { documents: [document], folders: [], grantedDocumentIds: [ids.document] },
      '/api/proposals': { proposals: [proposal] },
      [`/api/proposals/${ids.proposal}`]: { proposal, items: [], milestones: [], acceptances: [] },
      '/api/notifications': { unreadCount: state.notificationRead ? 0 : 1, notifications: [notification] },
      '/api/messages': { conversations: [{ id: ids.conversation, client_id: ids.client, subject: 'Fixture conversation',
        created_at: now, last_message_at: now, client_name: client.full_name, status: 'open' }],
      messages: [{ id: 'fixture-message', body: 'Synthetic message for the browser layout test.', sender_id: ids.client,
        sender_role: 'client', created_at: now, read_at: now, attachments: [] }] },
    };
    if (routes[route]) return send(200, { ok: true, ...routes[route] });
    unknown.push({ route, method: request.method });
    return send(404, { ok: false, message: 'Missing browser fixture.' });
  }
  return { initialization, handle, requested, unknown, state };
}
