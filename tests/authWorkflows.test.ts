import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import {
  consumeAuthIntent,
  fetchGoogleOAuthEnabled,
  hasPendingRecoveryUrlParams,
  parseOAuthCallbackError,
  resolveSafeAuthRedirect,
  setAuthIntent,
  validatePasswordPolicy,
} from '../src/lib/authHelpers.ts';

test('parseOAuthCallbackError maps cancellation, expiry, and unknown errors without leaking raw text', () => {
  assert.equal(parseOAuthCallbackError('', ''), null);
  assert.match(parseOAuthCallbackError('?error=access_denied', '') ?? '', /cancelled/i);
  assert.match(parseOAuthCallbackError('', '#error_code=otp_expired&error_description=<script>x</script>') ?? '', /expired/i);
  assert.match(parseOAuthCallbackError('?error=provider_disabled', '') ?? '', /not enabled/i);
  const generic = parseOAuthCallbackError('?error=custom_raw_secret_token', '') ?? '';
  assert.equal(generic.includes('custom_raw_secret_token'), false);
  assert.match(generic, /could not be completed/i);
});

test('validatePasswordPolicy enforces minimum 8 characters and confirmation match', () => {
  assert.equal(validatePasswordPolicy('short').valid, false);
  assert.equal(validatePasswordPolicy('short').minLengthOk, false);
  assert.equal(validatePasswordPolicy('validpass1').valid, true);
  assert.equal(validatePasswordPolicy('validpass1', 'different').valid, false);
  assert.equal(validatePasswordPolicy('validpass1', 'different').matchesConfirm, false);
  assert.equal(validatePasswordPolicy('validpass1', 'validpass1').valid, true);
});

test('resolveSafeAuthRedirect allows internal portal routes and blocks open redirects', () => {
  assert.equal(resolveSafeAuthRedirect('/client/projects'), '/client/projects');
  assert.equal(resolveSafeAuthRedirect('/client/invoices?tab=open'), '/client/invoices?tab=open');
  assert.equal(resolveSafeAuthRedirect('/admin/dashboard'), '/admin/dashboard');
  assert.equal(resolveSafeAuthRedirect('https://evil.example/client/dashboard'), '/workspace');
  assert.equal(resolveSafeAuthRedirect('//evil.example/client/dashboard'), '/workspace');
  assert.equal(resolveSafeAuthRedirect('/client/unknown'), '/workspace');
  assert.equal(resolveSafeAuthRedirect(null), '/workspace');
});

test('fetchGoogleOAuthEnabled checks Supabase external.google and fails closed on errors', async () => {
  assert.equal(await fetchGoogleOAuthEnabled('', 'anon'), false);
  assert.equal(
    await fetchGoogleOAuthEnabled('https://fixture.invalid', 'anon', async () =>
      Response.json({ external: { google: true, email: true } }),
    ),
    true,
  );
  assert.equal(
    await fetchGoogleOAuthEnabled('https://fixture.invalid', 'anon', async () =>
      Response.json({ external: { google: false, email: true } }),
    ),
    false,
  );
  assert.equal(
    await fetchGoogleOAuthEnabled('https://fixture.invalid', 'anon', async () =>
      new Response('error', { status: 500, headers: { 'Content-Type': 'text/plain' } }),
    ),
    false,
  );
  assert.equal(
    await fetchGoogleOAuthEnabled('https://fixture.invalid', 'anon', async () => {
      throw new Error('network down');
    }),
    false,
  );
});

test('hasPendingRecoveryUrlParams detects PKCE, OTP token_hash, and implicit recovery tokens without masking errors', () => {
  assert.equal(hasPendingRecoveryUrlParams('', ''), false);
  assert.equal(hasPendingRecoveryUrlParams('?code=abc123', ''), true);
  assert.equal(hasPendingRecoveryUrlParams('?token_hash=xyz&type=recovery', ''), true);
  assert.equal(hasPendingRecoveryUrlParams('?token_hash=xyz&type=signup', ''), false);
  assert.equal(hasPendingRecoveryUrlParams('', '#access_token=jwt&type=recovery'), true);
  assert.equal(hasPendingRecoveryUrlParams('', '#error=access_denied&error_code=otp_expired'), false);
  assert.equal(hasPendingRecoveryUrlParams('?code=abc&error=access_denied', ''), false);
});

test('auth intent defaults to client and degrades safely when sessionStorage is absent', () => {
  setAuthIntent('admin');
  assert.equal(consumeAuthIntent(), 'client');
});

test('recovery email template includes clickable ConfirmationURL button and plain fallback link', () => {
  const html = fs.readFileSync(new URL('../supabase/templates/recovery.html', import.meta.url), 'utf8');
  assert.match(html, /<a[^>]+href="\{\{\s*\.ConfirmationURL\s*\}\}"[^>]*>\s*Reset Password\s*<\/a>/i);
  assert.match(html, /\{\{\s*\.ConfirmationURL\s*\}\}/);
  assert.doesNotMatch(html, /<script/i);
});
