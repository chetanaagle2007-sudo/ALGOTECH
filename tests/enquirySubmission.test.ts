import assert from 'node:assert/strict';
import { test } from 'node:test';
import { resetDuplicateGuardForTesting, submitContactEnquiry } from '../src/lib/submissions.ts';

const values = { fullName: 'Synthetic Person', email: 'fixture@example.invalid', companyName: '',
  subject: 'Synthetic enquiry', message: 'An isolated regression test.', websiteHp: '' };

test('an enquiry in flight cannot be sent twice and an ambiguous response can be retried unchanged', async (t) => {
  resetDuplicateGuardForTesting();
  let complete!: (response: Response) => void;
  const firstResponse = new Promise<Response>((resolve) => { complete = resolve; });
  const fetch = t.mock.method(globalThis, 'fetch', () => firstResponse);
  const first = submitContactEnquiry(values, 2000);
  const duplicate = await submitContactEnquiry(values, 4000);
  assert.equal(duplicate.duplicateBlocked, true);
  assert.equal(fetch.mock.callCount(), 1);
  complete(Response.json({ ok: false, code: 'ENQUIRY_SAVE_FAILED' }, { status: 503 }));
  const result = await first;
  assert.equal(result.confirmationUnknown, true);
  assert.equal(result.unconfigured, undefined);
  fetch.mock.mockImplementationOnce(() => Promise.resolve(Response.json({ ok: true }, { status: 200 })));
  assert.equal((await submitContactEnquiry(values, 5000)).ok, true);
  assert.equal((await submitContactEnquiry(values, 7000)).duplicateBlocked, true);
  assert.equal(fetch.mock.callCount(), 2);
});
