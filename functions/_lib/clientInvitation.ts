import { outboundPaused } from './outbound.ts';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { PlatformEnv } from './supabase.ts';
import { errorResponse, isUuid, jsonResponse, parseJsonBody } from './http.ts';
import { isSafeEmailAddress } from '../api/emailService.ts';

export function invitationRedirect(configuredOrigin?: string): string | null {
  try {
    const url = new URL(configuredOrigin ?? '');
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || url.pathname !== '/') return null;
    return new URL('/client/reset-password', url.origin).href;
  } catch {
    return null;
  }
}

export async function requestClientInvitation(
  context: { request: Request; env: PlatformEnv },
  db: SupabaseClient,
  actorId: string,
  correlationId: string,
) {
  const redirect = invitationRedirect(context.env.PUBLIC_PORTAL_URL);
  if (outboundPaused(context.env) || context.env.CLIENT_INVITATIONS_ENABLED !== 'true' || !redirect) {
    return errorResponse(503, 'CLIENT_INVITES_DISABLED', 'Client invitations are disabled.', correlationId);
  }
  const body = await parseJsonBody<{ enquiryId?: unknown }>(context.request, 4096);
  if (!body.ok) return errorResponse(body.status, body.code, body.message, correlationId);
  const enquiryId = body.data.enquiryId;
  if (!isUuid(enquiryId)) return errorResponse(400, 'INVALID_ID', 'Valid enquiry ID is required.', correlationId);
  const review = () => errorResponse(409, 'CLIENT_INVITE_REVIEW', 'Check the invitation and Auth account before trying again.', correlationId);
  try {
    const { data: claim, error } = await db.rpc('reserve_enquiry_client_invite', {
      p_enquiry_id: enquiryId, p_actor_id: actorId,
    });
    if (error || claim?.code !== 'RESERVED' || typeof claim.email !== 'string' || !isSafeEmailAddress(claim.email)) return review();
    let userId: string | null = null;
    try {
      const result = await db.auth.admin.inviteUserByEmail(claim.email, {
        redirectTo: redirect, data: { full_name: claim.fullName },
      });
      if (!result.error && isUuid(result.data.user?.id) && result.data.user.email?.toLowerCase() === claim.email.toLowerCase()) {
        userId = result.data.user.id;
      }
    } catch {
      // The Auth request may have succeeded before the response was lost.
    }
    const update = await db.from('enquiry_client_invitations')
      .update({ status: userId ? 'requested' : 'review', invited_user_id: userId })
      .eq('enquiry_id', enquiryId).eq('status', 'pending').select('enquiry_id').maybeSingle();
    if (update.error || !update.data || !userId) return review();
    return jsonResponse({ ok: true, outcome: 'requested' }, 202, correlationId);
  } catch {
    return review();
  }
}
