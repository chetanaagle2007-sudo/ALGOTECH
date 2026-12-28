import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { SupabaseClient } from '@supabase/supabase-js';
import { invitationRedirect, requestClientInvitation } from '../functions/_lib/clientInvitation.ts';
import { extractBearerToken } from '../functions/_lib/supabase.ts';

test('invite links use only the configured HTTPS origin and fixed password setup path', () => {
  assert.equal(invitationRedirect('https://portal.example'), 'https://portal.example/client/reset-password');
  for (const candidate of ['http://portal.example', 'https://user@portal.example', 'https://portal.example/other', 'https://portal.example/?next=bad']) {
    assert.equal(invitationRedirect(candidate), null);
  }
});

test('the invitation API does not start an external operation with delivery disabled or a held reservation', async () => {
  const calls: string[] = [];
  const db = { rpc: async () => { calls.push('reservation'); return { data: { code: 'HELD' } }; } } as unknown as SupabaseClient;
  const request = () => new Request('https://portal.example/api/admin/enquiries?action=invite-client', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ enquiryId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' }),
  });
  const env = { PUBLIC_PORTAL_URL: 'https://portal.example' };
  assert.equal((await requestClientInvitation({ request: request(), env }, db, 'actor', 'correlation')).status, 503);
  assert.deepEqual(calls, []);
  assert.equal((await requestClientInvitation({
    request: request(), env: { ...env, CLIENT_INVITATIONS_ENABLED: 'true' },
  }, db, 'actor', 'correlation')).status, 409);
  assert.deepEqual(calls, ['reservation']);
});

test('API bearer parsing rejects malformed or oversized tokens before Auth lookup', () => {
  function token(value: string) {
    return extractBearerToken(new Request('https://portal.example', { headers: { authorization: value } }));
  }
  assert.equal(token('Bearer exampleHeader.payload.signature'), 'exampleHeader.payload.signature');
  assert.equal(token('Bearer exampleHeader. payload.signature'), null);
  assert.equal(token('Bearer ' + 'a'.repeat(8192) + '.payload.signature'), null);
});
