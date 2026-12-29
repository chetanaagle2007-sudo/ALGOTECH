import assert from 'node:assert/strict';
import test from 'node:test';
import {
  GOOGLE_SITE_VERIFICATION_CONTENT,
  onRequest,
} from '../functions/google6bb1553fb1407d6f.html.ts';

const URL_TARGET = 'https://algotech-website.pages.dev/google6bb1553fb1407d6f.html';

test('GET returns 200 with exact Google verification content and security headers', async () => {
  const response = onRequest({
    request: new Request(URL_TARGET, { method: 'GET' }),
  });

  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'text/html; charset=utf-8');
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(response.headers.get('x-frame-options'), 'DENY');
  assert.equal(
    response.headers.get('strict-transport-security'),
    'max-age=31536000; includeSubDomains',
  );
  assert.equal(await response.text(), GOOGLE_SITE_VERIFICATION_CONTENT);
  assert.equal(
    GOOGLE_SITE_VERIFICATION_CONTENT,
    'google-site-verification: google6bb1553fb1407d6f.html',
  );
});

test('HEAD returns 200 with empty body and matching headers', async () => {
  const response = onRequest({
    request: new Request(URL_TARGET, { method: 'HEAD' }),
  });

  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'text/html; charset=utf-8');
  assert.equal(await response.text(), '');
});

test('POST returns 405 with Allow: GET, HEAD', async () => {
  const response = onRequest({
    request: new Request(URL_TARGET, { method: 'POST' }),
  });

  assert.equal(response.status, 405);
  assert.equal(response.headers.get('allow'), 'GET, HEAD');
  assert.equal(await response.text(), 'Method Not Allowed');
});
