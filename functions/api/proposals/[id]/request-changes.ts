import { generateCorrelationId } from '../../../_lib/http.ts';
import { handleProposalDecision } from '../../../_lib/proposalActions.ts';
import type { PlatformEnv, PlatformTestContext } from '../../../_lib/supabase.ts';

export async function onRequest(
  context: { request: Request; env: PlatformEnv; params?: { id?: string } } & PlatformTestContext,
): Promise<Response> {
  return handleProposalDecision(context, generateCorrelationId(), 'changes_requested');
}
