import type { SupabaseClient } from '@supabase/supabase-js';
import type { UserRole } from './supabase.ts';

export type SegregatedEntityType =
  | 'user'
  | 'enquiry'
  | 'proposal'
  | 'project'
  | 'conversation'
  | 'invoice'
  | 'payment'
  | 'payment_event'
  | 'refund'
  | 'audit_log'
  | 'notification';

export interface SegregatedTestSets {
  user: Set<string>;
  enquiry: Set<string>;
  proposal: Set<string>;
  project: Set<string>;
  conversation: Set<string>;
  invoice: Set<string>;
  payment: Set<string>;
  payment_event: Set<string>;
  refund: Set<string>;
  audit_log: Set<string>;
  notification: Set<string>;
}

export function createEmptySegregatedSets(): SegregatedTestSets {
  return {
    user: new Set(),
    enquiry: new Set(),
    proposal: new Set(),
    project: new Set(),
    conversation: new Set(),
    invoice: new Set(),
    payment: new Set(),
    payment_event: new Set(),
    refund: new Set(),
    audit_log: new Set(),
    notification: new Set(),
  };
}

/**
 * Allows ONLY verified administrators to opt into viewing archived pre-launch
 * Test Mode evidence via `?includeArchivedTest=true`. Clients NEVER see archived records.
 */
export function shouldIncludeArchivedTest(requestUrl: string, role: UserRole): boolean {
  if (role !== 'admin') return false;
  try {
    return new URL(requestUrl).searchParams.get('includeArchivedTest') === 'true';
  } catch {
    return false;
  }
}

export function isInvalidTestEmail(email: unknown): boolean {
  if (typeof email !== 'string') return false;
  const lower = email.trim().toLowerCase();
  return lower.endsWith('.invalid') || lower.includes('@algotech-qa.invalid');
}

export function isSegregatedUser(
  userId: unknown,
  email: unknown,
  sets: SegregatedTestSets,
): boolean {
  if (isInvalidTestEmail(email)) return true;
  if (typeof userId === 'string' && sets.user.has(userId)) return true;
  return false;
}

export function isSegregatedRecord(
  type: SegregatedEntityType,
  id: unknown,
  sets: SegregatedTestSets,
): boolean {
  return typeof id === 'string' && sets[type].has(id);
}

/**
 * Loads the server-authoritative segregation allowlist (plus any `.invalid` synthetic profiles).
 * Degrades cleanly to empty sets when invoked against minimal unit-test mocks or pre-0028 DBs.
 */
export async function loadSegregatedTestSets(adminClient: SupabaseClient): Promise<SegregatedTestSets> {
  const sets = createEmptySegregatedSets();
  if (!adminClient || typeof adminClient.from !== 'function') return sets;

  try {
    const segQuery = adminClient.from('production_segregated_entities');
    if (segQuery && typeof segQuery.select === 'function') {
      const res = (await segQuery.select('entity_type, entity_id')) as {
        data?: Array<{ entity_type?: unknown; entity_id?: unknown }> | null;
        error?: unknown;
      } | undefined;
      if (res && !res.error && Array.isArray(res.data)) {
        for (const row of res.data) {
          const type = String(row.entity_type || '') as SegregatedEntityType;
          const id = typeof row.entity_id === 'string' ? row.entity_id : '';
          if (id && Object.prototype.hasOwnProperty.call(sets, type)) {
            sets[type].add(id);
          }
        }
      }
    }
  } catch {
    // Graceful fallback for unit test mocks without production_segregated_entities stub.
  }

  try {
    const profQuery = adminClient.from('profiles');
    if (profQuery && typeof profQuery.select === 'function') {
      const res = (await profQuery.select('id, email')) as {
        data?: Array<{ id?: unknown; email?: unknown }> | null;
        error?: unknown;
      } | undefined;
      if (res && !res.error && Array.isArray(res.data)) {
        for (const row of res.data) {
          if (typeof row.id === 'string' && isInvalidTestEmail(row.email)) {
            sets.user.add(row.id);
          }
        }
      }
    }
  } catch {
    // Ignore when mocked profiles table doesn't support select('id, email').
  }

  return sets;
}
