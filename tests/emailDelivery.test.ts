import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

import {
  extractBrevoMessageId,
  parseSenderConfig,
  sanitizeProviderMessage,
  type EmailProvider,
} from '../functions/api/emailService.ts';
import {
  onRequest,
  deliverLegacySubmission as onRequestPost,
  resetRateLimiterForTesting,
  type Env,
} from '../functions/api/submit.ts';
import { escapeHtml, buildContactEmail, buildQuoteEmail, buildTransactionalNotificationEmail } from '../functions/api/emailTemplates.ts';
import { validateContactForm, validateQuoteForm } from '../src/lib/validation.ts';
import {
  submitContactEnquiry,
  submitQuoteEnquiry,
  resetDuplicateGuardForTesting,
} from '../src/lib/submissions.ts';

const originalFetch = globalThis.fetch;
const originalConsoleError = console.error;
const originalConsoleInfo = console.info;

function makeJsonRequest(body: unknown, headers: Record<string, string> = {}, method = 'POST'): Request {
  return new Request('https://algotech-website.pages.dev/api/submit', {
    method,
    headers: {
      'Content-Type': 'application/json',
      'CF-Connecting-IP': '203.0.113.10',
      ...headers,
    },
    body: method === 'POST' ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
  });
}

function validContactBody(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    formType: 'contact',
    fullName: 'Aarav Mehta',
    email: 'aarav@example.com',
    companyName: 'Acme Digital',
    subject: 'Custom Web Platform Enquiry',
    message: 'We want to build an internal operations dashboard with role-based access control.',
    websiteHp: '',
    elapsedMs: 4200,
    ...overrides,
  };
}

function validQuoteBody(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    formType: 'quote',
    fullName: 'Priya Nair',
    email: 'priya@example.com',
    companyName: 'Northstar Systems',
    country: 'India',
    serviceRequired: 'AI & Automation',
    projectTitle: 'Automated Document Triage Portal',
    projectDescription: 'Looking to automate document ingestion, classification, and reporting via REST APIs.',
    currency: 'INR',
    estimatedBudget: '₹1,50,000 – ₹5,00,000',
    expectedTimeline: '1–2 months',
    additionalRequirements: 'Role-based access and audit logs.',
    websiteHp: '',
    elapsedMs: 5500,
    ...overrides,
  };
}

const configuredEnv: Env = {
  BREVO_API_KEY: 'xkeysib-test-mock-secret-key-not-real-123456',
  CONTACT_RECIPIENT_EMAIL: 'inbox@example.com',
  CONTACT_SENDER_EMAIL: 'ALGOTECH Website <noreply@example.com>',
};

describe('ALGOTECH P0 Brevo Email Service & Submission Suite', () => {
  beforeEach(() => {
    resetRateLimiterForTesting();
    resetDuplicateGuardForTesting();
    globalThis.fetch = originalFetch;
    console.error = originalConsoleError;
    console.info = originalConsoleInfo;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    console.error = originalConsoleError;
    console.info = originalConsoleInfo;
  });

  it('1. delivers valid contact submission via Brevo v3 API with api-key, sender, replyTo, and correlationId', async () => {
    let capturedUrl = '';
    let capturedHeaders: Record<string, string> = {};
    const capturedBodies: Record<string, unknown>[] = [];

    globalThis.fetch = (async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
      capturedUrl = String(input);
      capturedHeaders = (init?.headers as Record<string, string>) || {};
      capturedBodies.push(JSON.parse(String(init?.body || '{}')) as Record<string, unknown>);
      return new Response(JSON.stringify({ messageId: '<202612011200.mock1@smtp-relay.mailin.fr>' }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    const res = await onRequestPost({
      request: makeJsonRequest(validContactBody()),
      env: configuredEnv,
    });
    const data = (await res.json()) as { ok: boolean; correlationId: string };

    assert.equal(res.status, 200);
    assert.equal(res.headers.get('Cache-Control'), 'no-store');
    assert.equal(res.headers.get('X-Content-Type-Options'), 'nosniff');
    assert.equal(data.ok, true);
    assert.ok(data.correlationId);
    assert.equal(res.headers.get('X-Correlation-ID'), data.correlationId);

    assert.equal(capturedUrl, 'https://api.brevo.com/v3/smtp/email');
    assert.equal(capturedHeaders['api-key'], 'xkeysib-test-mock-secret-key-not-real-123456');
    assert.ok(capturedHeaders['User-Agent']?.includes('ALGOTECH-Pages-Submit'));
    const [capturedBody] = capturedBodies;
    assert.ok(capturedBody);
    assert.deepEqual(capturedBody.sender, { name: 'ALGOTECH Website', email: 'noreply@example.com' });
    assert.deepEqual(capturedBody.to, [{ email: 'inbox@example.com' }]);
    assert.deepEqual(capturedBody.replyTo, { name: 'Aarav Mehta', email: 'aarav@example.com' });
    assert.ok(String(capturedBody.subject).startsWith('[ALGOTECH Contact]'));
    assert.ok(String(capturedBody.htmlContent).includes('Custom Web Platform Enquiry'));
    assert.ok(String(capturedBody.textContent).includes('Acme Digital'));
  });

  it('2. delivers valid quote submission with all structured fields via Brevo', async () => {
    const capturedBodies: Record<string, unknown>[] = [];

    globalThis.fetch = (async (_input: Parameters<typeof fetch>[0], init?: RequestInit) => {
      capturedBodies.push(JSON.parse(String(init?.body || '{}')) as Record<string, unknown>);
      return new Response(JSON.stringify({ messageId: '<202612011201.mock2@smtp-relay.mailin.fr>' }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    const res = await onRequestPost({
      request: makeJsonRequest(validQuoteBody()),
      env: configuredEnv,
    });
    const data = (await res.json()) as { ok: boolean; correlationId: string };

    assert.equal(res.status, 200);
    assert.equal(data.ok, true);
    assert.ok(data.correlationId);
    const [capturedBody] = capturedBodies;
    assert.ok(capturedBody);
    assert.ok(String(capturedBody.subject).includes('[ALGOTECH Quote] AI & Automation'));
    assert.ok(String(capturedBody.htmlContent).includes('Northstar Systems'));
    assert.ok(String(capturedBody.htmlContent).includes('INR'));
    assert.ok(String(capturedBody.textContent).includes('Automated Document Triage Portal'));
  });

  it('3. returns 503 INTEGRATION_NOT_CONFIGURED when BREVO_API_KEY, recipient, or sender is missing', async () => {
    const missingKey = await onRequestPost({
      request: makeJsonRequest(validContactBody()),
      env: {
        CONTACT_RECIPIENT_EMAIL: 'inbox@example.com',
        CONTACT_SENDER_EMAIL: 'noreply@example.com',
      },
    });
    assert.equal(missingKey.status, 503);
    assert.equal(((await missingKey.json()) as { code: string }).code, 'INTEGRATION_NOT_CONFIGURED');

    const missingRecipient = await onRequestPost({
      request: makeJsonRequest(validQuoteBody()),
      env: {
        BREVO_API_KEY: 'xkeysib-test-mock-secret-key-not-real-123456',
        CONTACT_SENDER_EMAIL: 'noreply@example.com',
      },
    });
    assert.equal(missingRecipient.status, 503);
    assert.equal(((await missingRecipient.json()) as { code: string }).code, 'INTEGRATION_NOT_CONFIGURED');

    const missingSender = await onRequestPost({
      request: makeJsonRequest(validContactBody()),
      env: {
        BREVO_API_KEY: 'xkeysib-test-mock-secret-key-not-real-123456',
        CONTACT_RECIPIENT_EMAIL: 'inbox@example.com',
      },
    });
    assert.equal(missingSender.status, 503);
    assert.equal(((await missingSender.json()) as { code: string }).code, 'INTEGRATION_NOT_CONFIGURED');
  });

  it('4. supports plain email and Display Name <email> senders, and rejects invalid sender/recipient configs', async () => {
    const logged: string[] = [];
    console.error = (msg?: unknown) => logged.push(String(msg));

    assert.deepEqual(parseSenderConfig('[noreply@example.com](mailto:noreply@example.com)'), {
      valid: false,
      email: '',
      name: '',
      normalized: '',
      reason: 'markdown_link',
    });
    assert.deepEqual(parseSenderConfig('mailto:noreply@example.com'), {
      valid: false,
      email: '',
      name: '',
      normalized: '',
      reason: 'mailto_prefix',
    });
    assert.deepEqual(parseSenderConfig('ALGOTECH noreply@example.com'), {
      valid: false,
      email: '',
      name: '',
      normalized: '',
      reason: 'missing_angle_brackets',
    });
    assert.deepEqual(parseSenderConfig('ALGOTECH <noreply@example.com> trailing'), {
      valid: false,
      email: '',
      name: '',
      normalized: '',
      reason: 'invalid_format',
    });
    assert.deepEqual(parseSenderConfig('< noreply@example.com >'), {
      valid: true,
      email: 'noreply@example.com',
      name: '',
      normalized: 'noreply@example.com',
      reason: 'ok',
    });
    assert.deepEqual(parseSenderConfig('"ALGOTECH < noreply@example.com >"'), {
      valid: true,
      email: 'noreply@example.com',
      name: 'ALGOTECH',
      normalized: 'ALGOTECH <noreply@example.com>',
      reason: 'ok',
    });

    const badSenderRes = await onRequestPost({
      request: makeJsonRequest(validContactBody()),
      env: {
        BREVO_API_KEY: 'xkeysib-test-mock-secret-key-not-real-123456',
        CONTACT_RECIPIENT_EMAIL: 'inbox@example.com',
        CONTACT_SENDER_EMAIL: '[noreply@example.com](mailto:noreply@example.com)',
      },
    });
    assert.equal(badSenderRes.status, 500);
    assert.equal(((await badSenderRes.json()) as { code: string }).code, 'SERVER_CONFIG_ERROR');
    assert.ok(
      logged.some(
        (line) =>
          line.includes('"classification":"invalid_sender"') &&
          line.includes('"providerErrorType":"markdown_link"'),
      ),
    );

    const badRecipientRes = await onRequestPost({
      request: makeJsonRequest(validContactBody()),
      env: {
        BREVO_API_KEY: 'xkeysib-test-mock-secret-key-not-real-123456',
        CONTACT_RECIPIENT_EMAIL: 'not-an-email',
        CONTACT_SENDER_EMAIL: 'noreply@example.com',
      },
    });
    assert.equal(badRecipientRes.status, 500);
    assert.equal(((await badRecipientRes.json()) as { code: string }).code, 'SERVER_CONFIG_ERROR');

    const capturedSenders: Array<{ email: string; name?: string }> = [];
    globalThis.fetch = (async (_input: Parameters<typeof fetch>[0], init?: RequestInit) => {
      const body = JSON.parse(String(init?.body || '{}')) as { sender: { email: string; name?: string } };
      capturedSenders.push(body.sender);
      return new Response(JSON.stringify({ messageId: '<ok-sender@smtp-relay.mailin.fr>' }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    const displaySenderRes = await onRequestPost({
      request: makeJsonRequest(validContactBody()),
      env: {
        BREVO_API_KEY: '"xkeysib-test-mock-secret-key-not-real-123456"',
        CONTACT_RECIPIENT_EMAIL: '"inbox@example.com"',
        CONTACT_SENDER_EMAIL: '"ALGOTECH < noreply@example.com >"',
      },
    });
    assert.equal(displaySenderRes.status, 200);

    const plainSenderRes = await onRequestPost({
      request: makeJsonRequest(validContactBody({ subject: 'Plain sender check' })),
      env: {
        BREVO_API_KEY: 'xkeysib-test-mock-secret-key-not-real-123456',
        CONTACT_RECIPIENT_EMAIL: 'inbox@example.com',
        CONTACT_SENDER_EMAIL: 'noreply@example.com',
      },
    });
    assert.equal(plainSenderRes.status, 200);
    assert.deepEqual(capturedSenders, [
      { name: 'ALGOTECH', email: 'noreply@example.com' },
      { email: 'noreply@example.com' },
    ]);
  });

  it('5. classifies Brevo HTTP 400/422 sender, recipient, and validation rejections safely', async () => {
    const logged: string[] = [];
    console.error = (msg?: unknown) => logged.push(String(msg));

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ code: 'invalid_parameter', message: 'The sender email is not verified.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    const senderReject = await onRequestPost({
      request: makeJsonRequest(validContactBody()),
      env: configuredEnv,
    });
    const senderJson = (await senderReject.json()) as { ok: boolean; code: string; message: string };
    assert.equal(senderReject.status, 502);
    assert.equal(senderJson.code, 'DELIVERY_SENDER_REJECTED');
    assert.ok(!senderJson.message.includes('verified'));

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ code: 'invalid_parameter', message: 'The recipient address is invalid.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    const recipientReject = await onRequestPost({
      request: makeJsonRequest(validContactBody({ subject: 'Recipient reject test' })),
      env: configuredEnv,
    });
    assert.equal(recipientReject.status, 502);
    assert.equal(((await recipientReject.json()) as { code: string }).code, 'DELIVERY_RECIPIENT_REJECTED');

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ code: 'missing_parameter', message: 'Subject parameter is missing.' }), {
        status: 422,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    const validationReject = await onRequestPost({
      request: makeJsonRequest(validContactBody({ subject: 'Validation reject test' })),
      env: configuredEnv,
    });
    assert.equal(validationReject.status, 502);
    assert.equal(((await validationReject.json()) as { code: string }).code, 'DELIVERY_REJECTED');

    assert.ok(logged.some((line) => line.includes('"classification":"invalid_sender"')));
    assert.ok(logged.some((line) => line.includes('"classification":"invalid_recipient"')));
    assert.ok(logged.some((line) => line.includes('"classification":"validation_error"')));
  });

  it('6. classifies Brevo HTTP 401 and 403 as DELIVERY_AUTH_FAILED', async () => {
    for (const status of [401, 403]) {
      globalThis.fetch = (async () =>
        new Response(JSON.stringify({ code: 'unauthorized', message: 'Key not found in Brevo' }), {
          status,
          headers: { 'Content-Type': 'application/json' },
        })) as typeof fetch;

      const res = await onRequestPost({
        request: makeJsonRequest(validContactBody()),
        env: configuredEnv,
      });
      const data = (await res.json()) as { ok: boolean; code: string; message: string };
      assert.equal(res.status, 502);
      assert.equal(data.ok, false);
      assert.equal(data.code, 'DELIVERY_AUTH_FAILED');
      assert.ok(!data.message.includes('Key not found'));
    }
  });

  it('7. classifies Brevo HTTP 429 as PROVIDER_RATE_LIMITED with Retry-After and HTTP 500 as DELIVERY_FAILED', async () => {
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ code: 'too_many_requests', message: 'Rate limit exceeded' }), {
        status: 429,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    const rateRes = await onRequestPost({
      request: makeJsonRequest(validContactBody()),
      env: configuredEnv,
    });
    assert.equal(rateRes.status, 429);
    assert.equal(rateRes.headers.get('Retry-After'), '60');
    assert.equal(((await rateRes.json()) as { code: string }).code, 'PROVIDER_RATE_LIMITED');

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ message: 'Internal provider failure trace' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    const serverErrRes = await onRequestPost({
      request: makeJsonRequest(validContactBody({ subject: 'Server error check' })),
      env: configuredEnv,
    });
    const serverErrData = (await serverErrRes.json()) as { ok: boolean; code: string; message: string };
    assert.equal(serverErrRes.status, 502);
    assert.equal(serverErrData.code, 'DELIVERY_FAILED');
    assert.ok(!serverErrData.message.includes('Internal provider failure trace'));
  });

  it('8. handles Brevo network failures and AbortError timeouts cleanly on server and client', async () => {
    globalThis.fetch = (async () => {
      throw new Error('ECONNREFUSED upstream');
    }) as typeof fetch;

    const serverRes = await onRequestPost({
      request: makeJsonRequest(validContactBody()),
      env: configuredEnv,
    });
    assert.equal(serverRes.status, 502);
    assert.equal(((await serverRes.json()) as { code: string }).code, 'DELIVERY_FAILED');

    const clientRes = await submitContactEnquiry(
      {
        fullName: 'Aarav Mehta',
        email: 'aarav@example.com',
        companyName: '',
        subject: 'Network test',
        message: 'Testing client network failure handling cleanly.',
        websiteHp: '',
      },
      3000,
    );
    assert.equal(clientRes.ok, false);
    assert.ok(clientRes.message.includes('Network error'));

    globalThis.fetch = (async () => {
      const err = new Error('The operation was aborted');
      err.name = 'AbortError';
      throw err;
    }) as typeof fetch;

    const timeoutRes = await onRequestPost({
      request: makeJsonRequest(validQuoteBody()),
      env: configuredEnv,
    });
    const timeoutData = (await timeoutRes.json()) as { ok: boolean; code: string; correlationId: string };
    assert.equal(timeoutRes.status, 504);
    assert.equal(timeoutData.code, 'DELIVERY_TIMEOUT');
    assert.ok(timeoutData.correlationId);
  });

  it('9. rejects invalid payload, invalid JSON, bad email, CR/LF injection, and oversized bodies', async () => {
    const clientErrors = validateContactForm({
      fullName: 'Aarav',
      email: 'not-an-email',
      companyName: '',
      subject: 'Hi',
      message: 'Short',
      websiteHp: '',
    });
    assert.ok(clientErrors.email && clientErrors.subject && clientErrors.message);

    const invalidJsonRes = await onRequestPost({
      request: makeJsonRequest('{bad-json'),
      env: configuredEnv,
    });
    assert.equal(invalidJsonRes.status, 400);
    assert.equal(((await invalidJsonRes.json()) as { code: string }).code, 'INVALID_JSON');

    const crlfRes = await onRequestPost({
      request: makeJsonRequest(validContactBody({ email: 'bad@example.com\r\nBcc: attacker@evil.com' })),
      env: configuredEnv,
    });
    assert.equal(crlfRes.status, 400);
    assert.equal(((await crlfRes.json()) as { code: string }).code, 'VALIDATION_ERROR');

    const oversizedHeaderRes = await onRequestPost({
      request: makeJsonRequest(validContactBody(), { 'Content-Length': '40000' }),
      env: configuredEnv,
    });
    assert.equal(oversizedHeaderRes.status, 413);
    assert.equal(((await oversizedHeaderRes.json()) as { code: string }).code, 'PAYLOAD_TOO_LARGE');

    const oversizedBodyRes = await onRequestPost({
      request: makeJsonRequest(validContactBody({ message: 'x'.repeat(35000) })),
      env: configuredEnv,
    });
    assert.equal(oversizedBodyRes.status, 413);
  });

  it('10. rejects non-POST HTTP methods, invalid formType, service, and currency', async () => {
    const getRes = await onRequest({
      request: makeJsonRequest({}, {}, 'GET'),
      env: configuredEnv,
    });
    assert.equal(getRes.status, 405);
    assert.equal(getRes.headers.get('Allow'), 'POST');

    const badTypeRes = await onRequestPost({
      request: makeJsonRequest(validContactBody({ formType: 'newsletter' })),
      env: configuredEnv,
    });
    assert.equal(badTypeRes.status, 400);
    assert.equal(((await badTypeRes.json()) as { code: string }).code, 'INVALID_TYPE');

    const quoteErrors = validateQuoteForm({
      fullName: 'Priya Nair',
      email: 'priya@example.com',
      companyName: '',
      country: 'India',
      serviceRequired: '',
      projectTitle: 'Portal Build',
      projectDescription: 'Detailed description with at least twenty characters.',
      currency: 'INR',
      estimatedBudget: '₹1,50,000 – ₹5,00,000',
      expectedTimeline: '1–2 months',
      additionalRequirements: '',
      websiteHp: '',
    });
    assert.ok(quoteErrors.serviceRequired);

    const badServiceRes = await onRequestPost({
      request: makeJsonRequest(validQuoteBody({ serviceRequired: 'Crypto Mining' })),
      env: configuredEnv,
    });
    assert.equal(badServiceRes.status, 400);

    const badCurrencyRes = await onRequestPost({
      request: makeJsonRequest(validQuoteBody({ currency: 'BTC' })),
      env: configuredEnv,
    });
    assert.equal(badCurrencyRes.status, 400);
  });

  it('11. enforces spam honeypot, minimum interaction time, duplicate prevention, and IP rate limiting', async () => {
    const hpRes = await onRequestPost({
      request: makeJsonRequest(validContactBody({ websiteHp: 'https://spam-link.example' })),
      env: configuredEnv,
    });
    assert.equal(hpRes.status, 400);
    assert.equal(((await hpRes.json()) as { code: string }).code, 'SPAM_DETECTED');

    const fastRes = await onRequestPost({
      request: makeJsonRequest(validQuoteBody({ elapsedMs: 300 })),
      env: configuredEnv,
    });
    assert.equal(fastRes.status, 429);
    assert.equal(((await fastRes.json()) as { code: string }).code, 'TOO_FAST');

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ ok: true, correlationId: 'corr-1', message: 'Delivered' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    const payload = {
      fullName: 'Priya Nair',
      email: 'priya@example.com',
      companyName: 'Northstar',
      country: 'India',
      serviceRequired: 'Web Application',
      projectTitle: 'Operations Portal',
      projectDescription: 'Building an internal analytics and role management portal.',
      currency: 'USD' as const,
      estimatedBudget: '$5,000 – $15,000',
      expectedTimeline: '1–2 months',
      additionalRequirements: '',
      websiteHp: '',
    };

    const first = await submitQuoteEnquiry(payload, 3500);
    assert.equal(first.ok, true);

    const duplicate = await submitQuoteEnquiry(payload, 4000);
    assert.equal(duplicate.ok, false);
    assert.equal(duplicate.duplicateBlocked, true);

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ messageId: '<burst-ok@smtp-relay.mailin.fr>' }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    for (let i = 0; i < 5; i += 1) {
      const okRes = await onRequestPost({
        request: makeJsonRequest(validContactBody({ subject: `Burst check ${i}` }), {
          'CF-Connecting-IP': '198.51.100.77',
        }),
        env: configuredEnv,
      });
      assert.equal(okRes.status, 200);
    }

    const rateLimitedRes = await onRequestPost({
      request: makeJsonRequest(validContactBody({ subject: 'Burst check 6' }), {
        'CF-Connecting-IP': '198.51.100.77',
      }),
      env: configuredEnv,
    });
    assert.equal(rateLimitedRes.status, 429);
    assert.equal(rateLimitedRes.headers.get('Retry-After'), '60');
    assert.equal(((await rateLimitedRes.json()) as { code: string }).code, 'RATE_LIMITED');
  });

  it('12. escapes HTML and strips header CR/LF in Contact and Quote email templates', () => {
    const escaped = escapeHtml(`<img src=x onerror="alert('xss')"> & "test"`);
    assert.equal(escaped, '&lt;img src=x onerror=&quot;alert(&#39;xss&#39;)&quot;&gt; &amp; &quot;test&quot;');

    const contactRendered = buildContactEmail({
      fullName: 'Test <User>',
      email: 'test@example.com',
      subject: 'Line1\r\nBcc:evil@example.com',
      message: '<script>alert(1)</script>',
      submittedAtIso: '2026-12-01T12:00:00.000Z',
    });
    assert.ok(!/[\r\n]/.test(contactRendered.subject));
    assert.ok(!contactRendered.html.includes('<script>'));
    assert.ok(contactRendered.html.includes('&lt;script&gt;'));

    const quoteRendered = buildQuoteEmail({
      fullName: 'Test User',
      email: 'test@example.com',
      country: 'India',
      serviceRequired: 'Web Application',
      projectTitle: 'Portal\nBcc:evil@example.com',
      projectDescription: '<svg onload="alert(1)">Scope</svg>',
      currency: 'INR',
      estimatedBudget: '₹1,50,000 – ₹5,00,000',
      expectedTimeline: '1–2 months',
      submittedAtIso: '2026-12-01T12:00:00.000Z',
    });
    assert.ok(!/[\r\n]/.test(quoteRendered.subject));
    assert.ok(!quoteRendered.html.includes('<svg'));
    assert.ok(quoteRendered.html.includes('&lt;svg'));
  });

  it('13. requires a valid non-empty Brevo messageId and rejects malformed or non-JSON 2xx responses', async () => {
    assert.equal(extractBrevoMessageId(''), null);
    assert.equal(extractBrevoMessageId('   '), null);
    assert.equal(extractBrevoMessageId('<html>OK</html>'), null);
    assert.equal(extractBrevoMessageId('{}'), null);
    assert.equal(extractBrevoMessageId('{"messageId":""}'), null);
    assert.equal(extractBrevoMessageId('{"messageId":"   "}'), null);
    assert.equal(extractBrevoMessageId('{"messageId":12345}'), null);
    assert.equal(extractBrevoMessageId('{"messageId":"abc","error":"bad"}'), null);
    assert.equal(extractBrevoMessageId('{"messageId":"<123@brevo>"}'), '<123@brevo>');

    const invalidPayloads = [
      { body: '', contentType: 'application/json' },
      { body: JSON.stringify({}), contentType: 'application/json' },
      { body: JSON.stringify({ messageId: '   ' }), contentType: 'application/json' },
      { body: JSON.stringify({ error: { message: 'hidden provider failure' } }), contentType: 'application/json' },
      { body: '<html>Unexpected Proxy Page</html>', contentType: 'text/html' },
    ];

    for (let i = 0; i < invalidPayloads.length; i += 1) {
      const sample = invalidPayloads[i];
      globalThis.fetch = (async () =>
        new Response(sample.body, {
          status: 201,
          headers: { 'Content-Type': sample.contentType },
        })) as typeof fetch;

      const res = await onRequestPost({
        request: makeJsonRequest(validContactBody({ subject: `Malformed check ${i}` })),
        env: configuredEnv,
      });
      const data = (await res.json()) as { ok: boolean; code: string; message: string };
      assert.equal(res.status, 502);
      assert.equal(data.ok, false);
      assert.equal(data.code, 'DELIVERY_FAILED');
      assert.ok(!data.message.includes('hidden provider failure'));
    }
  });

  it('14. prevents API key, header secret, or visitor PII leakage in logs and responses', async () => {
    const allLogs: string[] = [];
    console.info = (msg?: unknown) => allLogs.push(String(msg));
    console.error = (msg?: unknown) => allLogs.push(String(msg));

    const scrubbed = sanitizeProviderMessage(
      'Auth failed for inbox@example.com with xkeysib-secret1234567890-abcdef and Bearer tok_12345',
      ['custom-env-secret-value'],
    );
    assert.equal(scrubbed.includes('inbox@example.com'), false);
    assert.equal(scrubbed.includes('xkeysib-secret1234567890-abcdef'), false);
    assert.equal(scrubbed.includes('tok_12345'), false);
    assert.ok(scrubbed.includes('[REDACTED_EMAIL]'));
    assert.ok(scrubbed.includes('[REDACTED_KEY]'));
    assert.ok(scrubbed.includes('Bearer [REDACTED]'));

    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          code: 'unauthorized',
          message: 'API key xkeysib-test-mock-secret-key-not-real-123456 rejected for user@example.com',
        }),
        {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        },
      )) as typeof fetch;

    const res = await onRequestPost({
      request: makeJsonRequest(
        validContactBody({
          email: 'visitor-private@example.com',
          message: 'Confidential message body that must not appear in worker logs.',
        }),
      ),
      env: configuredEnv,
    });

    const responseText = await res.text();
    const combinedLogs = allLogs.join('\n');

    assert.equal(responseText.includes('xkeysib-test-mock-secret-key-not-real-123456'), false);
    assert.equal(responseText.includes('inbox@example.com'), false);
    assert.equal(combinedLogs.includes('xkeysib-test-mock-secret-key-not-real-123456'), false);
    assert.equal(combinedLogs.includes('inbox@example.com'), false);
    assert.equal(combinedLogs.includes('user@example.com'), false);
    assert.equal(combinedLogs.includes('visitor-private@example.com'), false);
    assert.equal(combinedLogs.includes('Confidential message body'), false);
    assert.ok(combinedLogs.includes('[REDACTED_KEY]'));
    assert.ok(combinedLogs.includes('[REDACTED_EMAIL]'));
  });

  it('15. rejects CR and LF characters in sender config before normalization without logging secrets', async () => {
    const allLogs: string[] = [];
    console.info = (msg?: unknown) => allLogs.push(String(msg));
    console.error = (msg?: unknown) => allLogs.push(String(msg));

    const crlfSamples = [
      'ALGOTECH <noreply@example.com>\r\nBcc: attacker@evil.com',
      'ALGOTECH <noreply@example.com>\nReply-To: attacker@evil.com',
      'noreply@example.com\r',
      '\nnoreply@example.com',
    ];

    for (const sample of crlfSamples) {
      assert.deepEqual(parseSenderConfig(sample), {
        valid: false,
        email: '',
        name: '',
        normalized: '',
        reason: 'invalid_format',
      });
    }

    const res = await onRequestPost({
      request: makeJsonRequest(validContactBody()),
      env: {
        BREVO_API_KEY: 'xkeysib-test-mock-secret-key-not-real-123456',
        CONTACT_RECIPIENT_EMAIL: 'inbox@example.com',
        CONTACT_SENDER_EMAIL: 'ALGOTECH <noreply@example.com>\r\nBcc: secret-leak@evil.com',
      },
    });
    const data = (await res.json()) as { ok: boolean; code: string };
    const combinedLogs = allLogs.join('\n');

    assert.equal(res.status, 500);
    assert.equal(data.code, 'SERVER_CONFIG_ERROR');
    assert.ok(combinedLogs.includes('"classification":"invalid_sender"'));
    assert.ok(combinedLogs.includes('"providerErrorType":"invalid_format"'));
    assert.equal(combinedLogs.includes('secret-leak@evil.com'), false);
    assert.equal(combinedLogs.includes('noreply@example.com'), false);
    assert.equal(combinedLogs.includes('xkeysib-test-mock-secret-key-not-real-123456'), false);
  });

  it('16. extracts and redacts HTML, nested JSON, and empty provider error responses safely', async () => {
    const logged: string[] = [];
    console.error = (msg?: unknown) => logged.push(String(msg));

    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({ error: { code: 'schema_error', message: 'Invalid field replyTo for user@example.com' } }),
        { status: 400, headers: { 'Content-Type': 'application/json' } },
      )) as typeof fetch;

    const nestedRes = await onRequestPost({
      request: makeJsonRequest(validContactBody()),
      env: configuredEnv,
    });
    assert.equal(nestedRes.status, 502);

    globalThis.fetch = (async () =>
      new Response('<html><head><title>400 Bad Request</title></head><body>Header error</body></html>', {
        status: 400,
        headers: { 'Content-Type': 'text/html' },
      })) as typeof fetch;

    const htmlRes = await onRequestPost({
      request: makeJsonRequest(validContactBody({ subject: 'HTML 400 check' })),
      env: configuredEnv,
    });
    assert.equal(htmlRes.status, 502);

    globalThis.fetch = (async () => new Response(null, { status: 400 })) as typeof fetch;
    const emptyRes = await onRequestPost({
      request: makeJsonRequest(validContactBody({ subject: 'Empty 400 check' })),
      env: configuredEnv,
    });
    assert.equal(emptyRes.status, 502);

    const joinedLogs = logged.join('\n');
    assert.ok(joinedLogs.includes('"providerErrorType":"schema_error"'));
    assert.ok(joinedLogs.includes('[REDACTED_EMAIL]'));
    assert.equal(joinedLogs.includes('user@example.com'), false);
    assert.ok(joinedLogs.includes('"providerContentType":"text/html"'));
    assert.ok(joinedLogs.includes('"providerContentType":"empty"'));
    assert.ok(joinedLogs.includes('"providerBodyLength":0'));
  });

  it('17. supports custom EmailProvider injection and preserves webhook fallback when Brevo is unset', async () => {
    let customProviderCalled = false;
    const customProvider: EmailProvider = {
      name: 'custom-test-provider',
      async sendEmail(req) {
        customProviderCalled = true;
        assert.equal(req.sender.email, 'noreply@example.com');
        assert.equal(req.recipient.email, 'inbox@example.com');
        return {
          ok: true,
          provider: 'custom-test-provider',
          providerStatus: 202,
          messageId: 'custom-msg-1',
        };
      },
    };

    const providerRes = await onRequestPost({
      request: makeJsonRequest(validContactBody()),
      env: configuredEnv,
      emailProvider: customProvider,
    });
    assert.equal(providerRes.status, 200);
    assert.equal(customProviderCalled, true);

    let webhookHeaders: Record<string, string> = {};
    globalThis.fetch = (async (_input: Parameters<typeof fetch>[0], init?: RequestInit) => {
      webhookHeaders = (init?.headers as Record<string, string>) || {};
      return new Response(JSON.stringify({ received: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    const webhookRes = await onRequestPost({
      request: makeJsonRequest(validContactBody({ subject: 'Webhook fallback test' })),
      env: {
        CONTACT_WEBHOOK_URL: 'https://hooks.example.com/submit',
        CONTACT_WEBHOOK_SECRET: 'hook_secret_123',
      },
    });
    assert.equal(webhookRes.status, 200);
    assert.equal(webhookHeaders['X-Webhook-Secret'], 'hook_secret_123');
  });

  it('18. handles empty or non-string optional fields cleanly without crashing', async () => {
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ messageId: '<optional-ok@smtp-relay.mailin.fr>' }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    const contactRes = await onRequestPost({
      request: makeJsonRequest(validContactBody({ companyName: 12345 })),
      env: configuredEnv,
    });
    assert.equal(contactRes.status, 200);

    const quoteRes = await onRequestPost({
      request: makeJsonRequest(validQuoteBody({ companyName: '', additionalRequirements: null })),
      env: configuredEnv,
    });
    assert.equal(quoteRes.status, 200);
  });

  it('20. routes submit.onRequest to Brevo fallback without Supabase config and fails closed when paused or routed to Supabase', async () => {
    const pausedRes = await onRequest({
      request: makeJsonRequest(validContactBody()),
      env: { ...configuredEnv, OUTBOUND_COMMUNICATIONS_PAUSED: 'true' },
    });
    assert.equal(pausedRes.status, 503);
    assert.equal(((await pausedRes.json()) as { code: string }).code, 'DELIVERY_PAUSED');

    let brevoCalled = 0;
    globalThis.fetch = (async () => {
      brevoCalled += 1;
      return new Response(JSON.stringify({ messageId: '<msg-20@brevo.invalid>' }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    const fallbackRes = await onRequest({
      request: makeJsonRequest(validContactBody()),
      env: configuredEnv,
    });
    assert.equal(fallbackRes.status, 200);
    assert.equal(brevoCalled, 1);

    const supabasePathRes = await onRequest({
      request: makeJsonRequest(validContactBody()),
      env: {
        ...configuredEnv,
        SUPABASE_URL: 'https://xmcakbwypqgccwrghjqd.supabase.co',
        SUPABASE_SERVICE_ROLE_KEY: 'mock-service-key-for-routing-test',
      },
    });
    assert.equal(supabasePathRes.status, 503);
    assert.equal(((await supabasePathRes.json()) as { code: string }).code, 'INTEGRATION_NOT_CONFIGURED');
    assert.equal(brevoCalled, 1);
  });

  it('19. renders clickable safe HTTPS CTA and portal footer in transactional emails while neutralizing unsafe URLs', () => {
    const safeRendered = buildTransactionalNotificationEmail({
      subject: 'Invoice Paid',
      badge: 'Payment Receipt',
      heading: 'Payment Confirmed',
      intro: 'Your invoice payment was received.',
      rows: [{ label: 'Invoice', value: 'ALG-001' }],
      actionUrl: 'https://algotech-website.pages.dev/client/invoices',
      actionLabel: 'View Invoice',
      timestampIso: '2026-12-19T15:00:00Z',
    });
    assert.ok(safeRendered.html.includes('href="https://algotech-website.pages.dev/client/invoices"'));
    assert.ok(safeRendered.html.includes('rel="noopener noreferrer"'));
    assert.ok(safeRendered.html.includes('Sent via ALGOTECH Client Portal notification service.'));
    assert.equal(safeRendered.html.includes('Sent via website enquiry pipeline.'), false);

    for (const unsafeUrl of ['javascript:alert(1)', 'http://example.com/client', 'data:text/html,<script>x</script>']) {
      const unsafeRendered = buildTransactionalNotificationEmail({
        subject: 'Alert',
        badge: 'Notice',
        heading: 'Check Link',
        intro: 'Testing unsafe action URL handling.',
        rows: [{ label: 'Ref', value: '123' }],
        actionUrl: unsafeUrl,
        actionLabel: 'Open',
        timestampIso: '2026-12-19T15:00:00Z',
      });
      assert.equal(unsafeRendered.html.includes('href='), false, `Expected no href for ${unsafeUrl}`);
    }
  });
});
