import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assertPublicBuildEnv } from '../scripts/publicBuildEnv.ts';

test('public contact approval requires a valid address without exposing it in build errors', () => {
  assert.doesNotThrow(() => assertPublicBuildEnv({ VITE_PUBLIC_CONTACT_EMAIL: 'fixture@example.invalid' }));
  assert.doesNotThrow(() => assertPublicBuildEnv({ VITE_PUBLIC_CONTACT_EMAIL_APPROVED: 'true', VITE_PUBLIC_CONTACT_EMAIL: 'fixture@example.invalid' }));
  assert.throws(() => assertPublicBuildEnv({ VITE_PUBLIC_CONTACT_EMAIL_APPROVED: 'true', VITE_PUBLIC_CONTACT_EMAIL: 'fixture@example.invalid?subject=unexpected' }),
    { message: 'VITE_PUBLIC_CONTACT_EMAIL_APPROVED requires a valid public email address.' });
});

const key = (role: string) => `header.${Buffer.from(JSON.stringify({ role })).toString('base64url')}.fake`;
const https = { VITE_SUPABASE_URL: 'https://example.invalid' };

test('public build accepts an unconfigured portal or valid public key formats', () => {
  assert.doesNotThrow(() => assertPublicBuildEnv({}));
  assert.doesNotThrow(() => assertPublicBuildEnv({ ...https, VITE_SUPABASE_ANON_KEY: key('anon') }));
  assert.doesNotThrow(() => assertPublicBuildEnv({ ...https, VITE_SUPABASE_ANON_KEY: 'sb_publishable_fixture' }));
});

test('public build rejects privileged and unexpected browser variables without printing values', () => {
  assert.throws(() => assertPublicBuildEnv({ ...https, VITE_SUPABASE_ANON_KEY: key('service_role') }), /publishable key/);
  assert.throws(() => assertPublicBuildEnv({ ...https, VITE_SUPABASE_ANON_KEY: 'sb_secret_sensitivefixture' }), /publishable key/);
  assert.throws(() => assertPublicBuildEnv({ VITE_PAYMENT_SECRET: 'sensitivefixture' }), {
    message: 'Unexpected browser environment names: VITE_PAYMENT_SECRET',
  });
  assert.throws(() => assertPublicBuildEnv(https), /configured together/);
  const loopback = { VITE_SUPABASE_URL: 'http://127.0.0.1:1234', VITE_SUPABASE_ANON_KEY: 'sb_publishable_fixture' };
  assert.throws(() => assertPublicBuildEnv(loopback), /HTTPS origin/);
  assert.doesNotThrow(() => assertPublicBuildEnv(loopback, true));
});
