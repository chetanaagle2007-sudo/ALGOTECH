import type { SupabaseClient } from '@supabase/supabase-js';
import { isUuid } from './http.ts';

type ReferenceResult =
  | { ok: true; id: string | null }
  | { ok: false; status: 400 | 500; code: string; message: string };

export async function validateClientReference(
  adminClient: SupabaseClient,
  table: 'projects' | 'proposals' | 'enquiries',
  value: unknown,
  clientId: string,
): Promise<ReferenceResult> {
  if (value === undefined || value === null || value === '') {
    return { ok: true, id: null };
  }
  if (!isUuid(value)) {
    return { ok: false, status: 400, code: 'INVALID_CLIENT_REFERENCE', message: 'Invalid linked record ID.' };
  }
  try {
    const { data, error } = await adminClient
      .from(table)
      .select('id')
      .eq('id', value)
      .eq('client_id', clientId)
      .maybeSingle<{ id: string }>();
    if (error) {
      return { ok: false, status: 500, code: 'REFERENCE_VERIFY_FAILED', message: 'Unable to verify linked record.' };
    }
    if (!data) {
      return { ok: false, status: 400, code: 'INVALID_CLIENT_REFERENCE', message: 'Linked record is not assigned to the selected client.' };
    }
    return { ok: true, id: data.id };
  } catch {
    return { ok: false, status: 500, code: 'REFERENCE_VERIFY_FAILED', message: 'Unable to verify linked record.' };
  }
}
