import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { stripWrappingQuotes } from '../api/emailService.ts';
import type { NotificationEnv } from '../api/emailNotifications.ts';
import { errorResponse } from './http.ts';

export interface PlatformEnv extends NotificationEnv {
  PAYMENT_EMAIL_DISPATCH_ENABLED?: string;
  ENQUIRY_RATE_LIMIT_SECRET?: string;
  ENQUIRY_EMAIL_DISPATCH_ENABLED?: string;
  CLIENT_INVITATIONS_ENABLED?: string;
  CONTACT_WEBHOOK_URL?: string;
  CONTACT_WEBHOOK_SECRET?: string;
  SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  RAZORPAY_KEY_ID?: string;
  RAZORPAY_KEY_SECRET?: string;
  RAZORPAY_WEBHOOK_SECRET?: string;
  RAZORPAY_LIVE_RECOVERY_ENABLED?: string;
  PUBLIC_PORTAL_URL?: string;
}

export type UserRole = 'client' | 'admin';

export interface AuthenticatedActor {
  userId: string;
  email: string;
  role: UserRole;
  fullName: string;
}

export type AuthCheckResult =
  | { ok: true; actor: AuthenticatedActor; adminClient: SupabaseClient }
  | { ok: false; response: Response };

export interface PlatformTestContext {
  authResolver?: (request: Request) => Promise<AuthenticatedActor | null>;
  supabaseAdmin?: SupabaseClient;
}

export function hasSupabaseServerConfig(env: PlatformEnv): boolean {
  const url = stripWrappingQuotes(env.SUPABASE_URL);
  const serviceKey = stripWrappingQuotes(env.SUPABASE_SERVICE_ROLE_KEY);
  return Boolean(url && serviceKey);
}

export function createSupabaseAdminClient(env: PlatformEnv): SupabaseClient {
  const url = stripWrappingQuotes(env.SUPABASE_URL);
  const serviceKey = stripWrappingQuotes(env.SUPABASE_SERVICE_ROLE_KEY);
  if (!url || !serviceKey) {
    throw new Error('Supabase server credentials are missing.');
  }
  return createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export function extractBearerToken(request: Request): string | null {
  const authHeader = request.headers.get('authorization') || '';
  if (!authHeader.toLowerCase().startsWith('bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return token.length >= 16 && token.length <= 8192 && /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token)
    ? token : null;
}

/**
 * Verifies the caller's JWT with Supabase Auth and loads server-authoritative role from `user_roles`.
 * Never trusts client-provided role flags or mutable user_metadata.
 */
export async function requireAuth(
  context: { request: Request; env: PlatformEnv } & PlatformTestContext,
  correlationId: string,
  options: { requireAdmin?: boolean } = {},
): Promise<AuthCheckResult> {
  if (!context.supabaseAdmin && !hasSupabaseServerConfig(context.env)) {
    return {
      ok: false,
      response: errorResponse(
        503,
        'SUPABASE_NOT_CONFIGURED',
        'Platform backend database and authentication are not configured on this environment yet.',
        correlationId,
      ),
    };
  }

  const adminClient = context.supabaseAdmin ?? createSupabaseAdminClient(context.env);

  let actor: AuthenticatedActor | null;
  if (context.authResolver) {
    actor = await context.authResolver(context.request);
  } else {
    const token = extractBearerToken(context.request);
    if (!token) {
      return {
        ok: false,
        response: errorResponse(401, 'UNAUTHORIZED', 'Authentication token is required.', correlationId),
      };
    }

    const { data: userData, error: userErr } = await adminClient.auth.getUser(token);
    if (userErr || !userData.user || userData.user.is_anonymous || !userData.user.email_confirmed_at) {
      return {
        ok: false,
        response: errorResponse(401, 'UNAUTHORIZED', 'Invalid or expired session.', correlationId),
      };
    }

    const userId = userData.user.id;
    const { data: roleRow, error: roleErr } = await adminClient
      .from('user_roles')
      .select('role')
      .eq('user_id', userId)
      .maybeSingle<{ role: UserRole }>();

    if (roleErr) {
      return {
        ok: false,
        response: errorResponse(500, 'AUTH_LOOKUP_FAILED', 'Unable to verify account permissions.', correlationId),
      };
    }
    if (roleRow?.role !== 'admin' && roleRow?.role !== 'client') {
      return {
        ok: false,
        response: errorResponse(403, 'ACCOUNT_ROLE_REQUIRED', 'Account access is unavailable until a portal role is assigned.', correlationId),
      };
    }

    const { data: profileRow } = await adminClient
      .from('profiles')
      .select('full_name')
      .eq('id', userId)
      .maybeSingle<{ full_name: string }>();

    actor = {
      userId,
      email: userData.user.email || '',
      role: roleRow.role,
      fullName: profileRow?.full_name || userData.user.email || 'Client',
    };
  }

  if (!actor) {
    return {
      ok: false,
      response: errorResponse(401, 'UNAUTHORIZED', 'Authentication is required.', correlationId),
    };
  }

  if (options.requireAdmin && actor.role !== 'admin') {
    return {
      ok: false,
      response: errorResponse(403, 'FORBIDDEN', 'Administrator authorization is required.', correlationId),
    };
  }

  return { ok: true, actor, adminClient };
}

export async function recordAdminAuditLog(
  adminClient: SupabaseClient,
  params: {
    actorUserId: string;
    action: string;
    targetType: string;
    targetId?: string | null;
    metadata?: Record<string, unknown>;
  },
): Promise<void> {
  await adminClient.from('admin_audit_logs').insert({
    actor_user_id: params.actorUserId,
    action: params.action,
    target_type: params.targetType,
    target_id: params.targetId ?? null,
    metadata: params.metadata ?? {},
  });
}

export async function createNotificationRecord(
  adminClient: SupabaseClient,
  params: {
    userId: string;
    type: string;
    title: string;
    body: string;
    linkPath: string;
    entityType?: string;
    entityId?: string;
  },
): Promise<void> {
  await adminClient.from('notifications').insert({
    user_id: params.userId,
    type: params.type,
    title: params.title,
    body: params.body,
    link_path: params.linkPath,
    entity_type: params.entityType ?? null,
    entity_id: params.entityId ?? null,
  });
}

/**
 * Resolves all administrator user IDs for system alerts (new enquiry, message, proposal acceptance).
 */
export async function listAdminRecipientEmails(
  adminClient: SupabaseClient,
  fallbackAdminEmail?: string,
): Promise<Array<{ userId: string; email: string }>> {
  const { data: roleRows } = await adminClient
    .from('user_roles')
    .select('user_id')
    .eq('role', 'admin');

  const ids = (roleRows ?? []).map((r: { user_id: string }) => r.user_id);
  if (ids.length === 0) {
    const cleanFallback = stripWrappingQuotes(fallbackAdminEmail);
    return cleanFallback ? [] : [];
  }

  const { data: profileRows } = await adminClient
    .from('profiles')
    .select('id, email')
    .in('id', ids);

  return (profileRows ?? []).map((p: { id: string; email: string }) => ({
    userId: p.id,
    email: p.email,
  }));
}
