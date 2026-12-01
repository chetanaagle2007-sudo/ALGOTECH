import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

import {
  onRequest,
  onRequestPost,
  parseSenderConfig,
  sanitizeProviderMessage,
  resetRateLimiterForTesting,
  type Env,
} from '../functions/api/submit.ts';
import { escapeHtml, buildContactEmail, buildQuoteEmail } from '../functions/api/emailTemplates.ts';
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
  RESEND_API_KEY: 're_test_mock_secret_key_not_real',
  CONTACT_RECIPIENT_EMAIL: 'inbox@example.com',
  CONTACT_SENDER_EMAIL: 'ALGOTECH Website <noreply@example.com>',
};

describe('ALGOTECH Production Email Integration & Diagnostics Suite (26 Cases)', () => {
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

  it('1. handles valid contact submission with User-Agent header and correlationId', async () => {
    let capturedHeaders: Record<string, string> = {};
    let capturedBody: Record<string, unknown> | null = null;

    globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      capturedHeaders = (init?.headers as Record<string, string>) || {};
      capturedBody = JSON.parse(String(init?.body || '{}')) as Record<string, unknown>;
      return new Response(JSON.stringify({ id: 'mock_contact_id_1' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    const res = await onRequestPost({
      request: makeJsonRequest(validContactBody()),
      env: configuredEnv,
    });
    const data = (await res.json()) as { ok: boolean; correlationId: string };

    assert.equal(res.status, 200);
    assert.equal(data.ok, true);
    assert.ok(data.correlationId);
    assert.equal(res.headers.get('X-Correlation-ID'), data.correlationId);
    assert.ok(capturedHeaders['User-Agent']?.includes('ALGOTECH-Pages-Submit'));
    assert.equal(capturedHeaders.Authorization, 'Bearer re_test_mock_secret_key_not_real');
    assert.ok(capturedBody);
    assert.equal(capturedBody.reply_to, 'aarav@example.com');
    assert.ok(String(capturedBody.subject).startsWith('[ALGOTECH Contact]'));
  });

  it('2. handles valid quote submission with all fields and User-Agent header', async () => {
    let capturedHeaders: Record<string, string> = {};
    let capturedBody: Record<string, unknown> | null = null;

    globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      capturedHeaders = (init?.headers as Record<string, string>) || {};
      capturedBody = JSON.parse(String(init?.body || '{}')) as Record<string, unknown>;
      return new Response(JSON.stringify({ id: 'mock_quote_id_1' }), {
        status: 200,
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
    assert.ok(capturedHeaders['User-Agent']?.includes('ALGOTECH-Pages-Submit'));
    assert.ok(capturedBody);
    assert.ok(String(capturedBody.subject).includes('[ALGOTECH Quote] AI & Automation'));
    assert.ok(String(capturedBody.html).includes('Northstar Systems'));
    assert.ok(String(capturedBody.html).includes('INR'));
    assert.ok(String(capturedBody.text).includes('Automated Document Triage Portal'));
  });

  it('3. returns 503 INTEGRATION_NOT_CONFIGURED when RESEND_API_KEY is missing', async () => {
    const res = await onRequestPost({
      request: makeJsonRequest(validContactBody()),
      env: { CONTACT_RECIPIENT_EMAIL: 'inbox@example.com' },
    });
    const data = (await res.json()) as { ok: boolean; code: string };
    assert.equal(res.status, 503);
    assert.equal(data.ok, false);
    assert.equal(data.code, 'INTEGRATION_NOT_CONFIGURED');
  });

  it('4. returns 503 INTEGRATION_NOT_CONFIGURED when CONTACT_RECIPIENT_EMAIL is missing', async () => {
    const res = await onRequestPost({
      request: makeJsonRequest(validQuoteBody()),
      env: { RESEND_API_KEY: 're_test_mock_secret_key_not_real' },
    });
    const data = (await res.json()) as { ok: boolean; code: string };
    assert.equal(res.status, 503);
    assert.equal(data.ok, false);
    assert.equal(data.code, 'INTEGRATION_NOT_CONFIGURED');
  });

  it('5. rejects invalid sender configuration formats, logs reason safely, and normalizes valid sender headers', async () => {
    const logged: string[] = [];
    console.error = (msg?: unknown) => logged.push(String(msg));

    assert.deepEqual(parseSenderConfig('[onboarding@resend.dev](mailto:onboarding@resend.dev)'), {
      valid: false,
      normalized: '',
      reason: 'markdown_link',
    });
    assert.deepEqual(parseSenderConfig('mailto:onboarding@resend.dev'), {
      valid: false,
      normalized: '',
      reason: 'mailto_prefix',
    });
    assert.deepEqual(parseSenderConfig('ALGOTECH onboarding@resend.dev'), {
      valid: false,
      normalized: '',
      reason: 'missing_angle_brackets',
    });
    assert.deepEqual(parseSenderConfig('ALGOTECH <onboarding@resend.dev> trailing'), {
      valid: false,
      normalized: '',
      reason: 'invalid_format',
    });
    assert.deepEqual(parseSenderConfig('< onboarding@resend.dev >'), {
      valid: true,
      normalized: 'onboarding@resend.dev',
      reason: 'ok',
    });
    assert.deepEqual(parseSenderConfig('"ALGOTECH < onboarding@resend.dev >"'), {
      valid: true,
      normalized: 'ALGOTECH <onboarding@resend.dev>',
      reason: 'ok',
    });

    const markdownSenderRes = await onRequestPost({
      request: makeJsonRequest(validContactBody()),
      env: {
        RESEND_API_KEY: 're_test_mock_secret_key_not_real',
        CONTACT_RECIPIENT_EMAIL: 'inbox@example.com',
        CONTACT_SENDER_EMAIL: '[onboarding@resend.dev](mailto:onboarding@resend.dev)',
      },
    });
    const markdownSenderData = (await markdownSenderRes.json()) as { ok: boolean; code: string };
    assert.equal(markdownSenderRes.status, 500);
    assert.equal(markdownSenderData.ok, false);
    assert.equal(markdownSenderData.code, 'SERVER_CONFIG_ERROR');
    assert.ok(
      logged.some(
        (line) =>
          line.includes('"classification":"invalid_sender"') &&
          line.includes('"providerErrorType":"markdown_link"'),
      ),
    );

    const capturedFroms: string[] = [];
    globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body || '{}')) as { from: string };
      capturedFroms.push(body.from);
      return new Response(JSON.stringify({ id: 'mock_unquoted_1' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    const quotedEnvRes = await onRequestPost({
      request: makeJsonRequest(validContactBody()),
      env: {
        RESEND_API_KEY: '"re_test_mock_secret_key_not_real"',
        CONTACT_RECIPIENT_EMAIL: '"inbox@example.com"',
        CONTACT_SENDER_EMAIL: '"ALGOTECH < onboarding@resend.dev >"',
      },
    });
    assert.equal(quotedEnvRes.status, 200);

    const plainSenderRes = await onRequestPost({
      request: makeJsonRequest(validContactBody({ subject: 'Plain sender check' })),
      env: {
        RESEND_API_KEY: 're_test_mock_secret_key_not_real',
        CONTACT_RECIPIENT_EMAIL: 'inbox@example.com',
        CONTACT_SENDER_EMAIL: 'onboarding@resend.dev',
      },
    });
    assert.equal(plainSenderRes.status, 200);
    assert.deepEqual(capturedFroms, ['ALGOTECH <onboarding@resend.dev>', 'onboarding@resend.dev']);
  });

  it('6. classifies Resend HTTP 400/422 sender/recipient/validation errors cleanly', async () => {
    const logged: string[] = [];
    console.error = (msg?: unknown) => logged.push(String(msg));

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ name: 'validation_error', message: 'The from field is invalid.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    const res = await onRequestPost({
      request: makeJsonRequest(validContactBody()),
      env: configuredEnv,
    });
    const data = (await res.json()) as { ok: boolean; code: string; message: string };
    assert.equal(res.status, 502);
    assert.equal(data.ok, false);
    assert.equal(data.code, 'DELIVERY_SENDER_REJECTED');
    assert.ok(!data.message.includes('The from field is invalid.'));
    assert.ok(logged.some((line) => line.includes('"classification":"invalid_sender"')));
  });

  it('7. classifies Resend HTTP 401 and 403 as DELIVERY_AUTH_FAILED', async () => {
    for (const status of [401, 403]) {
      globalThis.fetch = (async () =>
        new Response(JSON.stringify({ name: 'restricted_api_key', message: 'Secret provider reason' }), {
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
      assert.ok(!data.message.includes('Secret provider reason'));
    }
  });

  it('8. classifies Resend HTTP 429 as PROVIDER_RATE_LIMITED with Retry-After', async () => {
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ name: 'rate_limit_exceeded', message: 'Too many requests' }), {
        status: 429,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    const res = await onRequestPost({
      request: makeJsonRequest(validContactBody()),
      env: configuredEnv,
    });
    const data = (await res.json()) as { ok: boolean; code: string };
    assert.equal(res.status, 429);
    assert.equal(res.headers.get('Retry-After'), '60');
    assert.equal(data.ok, false);
    assert.equal(data.code, 'PROVIDER_RATE_LIMITED');
  });

  it('9. classifies Resend HTTP 500 as DELIVERY_FAILED', async () => {
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ message: 'Internal secret trace' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    const res = await onRequestPost({
      request: makeJsonRequest(validContactBody()),
      env: configuredEnv,
    });
    const data = (await res.json()) as { ok: boolean; code: string; message: string };
    assert.equal(res.status, 502);
    assert.equal(data.ok, false);
    assert.equal(data.code, 'DELIVERY_FAILED');
    assert.ok(!data.message.includes('Internal secret trace'));
  });

  it('10. handles Resend network failures cleanly on server and client', async () => {
    globalThis.fetch = (async () => {
      throw new Error('ECONNREFUSED upstream');
    }) as typeof fetch;

    const serverRes = await onRequestPost({
      request: makeJsonRequest(validContactBody()),
      env: configuredEnv,
    });
    const serverData = (await serverRes.json()) as { ok: boolean; code: string };
    assert.equal(serverRes.status, 502);
    assert.equal(serverData.ok, false);
    assert.equal(serverData.code, 'DELIVERY_FAILED');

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
  });

  it('11. classifies Resend timeout (AbortError) as 504 DELIVERY_TIMEOUT', async () => {
    globalThis.fetch = (async () => {
      const err = new Error('The operation was aborted');
      err.name = 'AbortError';
      throw err;
    }) as typeof fetch;

    const res = await onRequestPost({
      request: makeJsonRequest(validQuoteBody()),
      env: configuredEnv,
    });
    const data = (await res.json()) as { ok: boolean; code: string; correlationId: string };
    assert.equal(res.status, 504);
    assert.equal(data.ok, false);
    assert.equal(data.code, 'DELIVERY_TIMEOUT');
    assert.ok(data.correlationId);
  });

  it('12. rejects invalid payload, invalid JSON, bad email, and CR/LF header injection', async () => {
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
  });

  it('13. rejects unsupported form type and non-POST HTTP methods', async () => {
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
  });

  it('14. rejects invalid service selection on server and client', async () => {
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

    const res = await onRequestPost({
      request: makeJsonRequest(validQuoteBody({ serviceRequired: 'Crypto Mining' })),
      env: configuredEnv,
    });
    assert.equal(res.status, 400);
    assert.equal(((await res.json()) as { code: string }).code, 'VALIDATION_ERROR');
  });

  it('15. rejects invalid currency on server', async () => {
    const res = await onRequestPost({
      request: makeJsonRequest(validQuoteBody({ currency: 'BTC' })),
      env: configuredEnv,
    });
    assert.equal(res.status, 400);
    assert.equal(((await res.json()) as { code: string }).code, 'VALIDATION_ERROR');
  });

  it('16. blocks spam honeypot submissions', async () => {
    const res = await onRequestPost({
      request: makeJsonRequest(validContactBody({ websiteHp: 'https://spam-link.example' })),
      env: configuredEnv,
    });
    assert.equal(res.status, 400);
    assert.equal(((await res.json()) as { code: string }).code, 'SPAM_DETECTED');
  });

  it('17. blocks instant automated submissions below minimum interaction time', async () => {
    const res = await onRequestPost({
      request: makeJsonRequest(validQuoteBody({ elapsedMs: 300 })),
      env: configuredEnv,
    });
    assert.equal(res.status, 429);
    assert.equal(((await res.json()) as { code: string }).code, 'TOO_FAST');
  });

  it('18. blocks duplicate client submissions and rate-limits rapid IP bursts', async () => {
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
    assert.equal(((await rateLimitedRes.json()) as { code: string }).code, 'RATE_LIMITED');
  });

  it('19. escapes HTML and strips header CR/LF in Contact and Quote emails', () => {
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

  it('20. never returns raw Resend payloads or accepts errored 2xx JSON as success', async () => {
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ error: { message: 'hidden provider failure' } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    const res = await onRequestPost({
      request: makeJsonRequest(validContactBody()),
      env: configuredEnv,
    });
    const data = (await res.json()) as { ok: boolean; code: string; message: string };
    assert.equal(res.status, 502);
    assert.equal(data.ok, false);
    assert.equal(data.code, 'DELIVERY_FAILED');
    assert.ok(!data.message.includes('hidden provider failure'));
  });

  it('21. prevents secret, Authorization, or visitor PII exposure in server diagnostic logs and responses', async () => {
    const allLogs: string[] = [];
    console.info = (msg?: unknown) => allLogs.push(String(msg));
    console.error = (msg?: unknown) => allLogs.push(String(msg));

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ name: 'invalid_api_key', message: 'API key re_test_mock_secret_key_not_real is invalid' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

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

    assert.equal(responseText.includes('re_test_mock_secret_key_not_real'), false);
    assert.equal(responseText.includes('inbox@example.com'), false);
    assert.equal(combinedLogs.includes('re_test_mock_secret_key_not_real'), false);
    assert.equal(combinedLogs.includes('Bearer'), false);
    assert.equal(combinedLogs.includes('inbox@example.com'), false);
    assert.equal(combinedLogs.includes('visitor-private@example.com'), false);
    assert.equal(combinedLogs.includes('Confidential message body'), false);
  });

  it('22. rejects CR and LF characters in sender config before normalization without logging secrets', async () => {
    const allLogs: string[] = [];
    console.info = (msg?: unknown) => allLogs.push(String(msg));
    console.error = (msg?: unknown) => allLogs.push(String(msg));

    const crlfSamples = [
      'ALGOTECH <onboarding@resend.dev>\r\nBcc: attacker@evil.com',
      'ALGOTECH <onboarding@resend.dev>\nReply-To: attacker@evil.com',
      'onboarding@resend.dev\r',
      '\nonboarding@resend.dev',
    ];

    for (const sample of crlfSamples) {
      assert.deepEqual(parseSenderConfig(sample), {
        valid: false,
        normalized: '',
        reason: 'invalid_format',
      });
    }

    const res = await onRequestPost({
      request: makeJsonRequest(validContactBody()),
      env: {
        RESEND_API_KEY: 're_test_mock_secret_key_not_real',
        CONTACT_RECIPIENT_EMAIL: 'inbox@example.com',
        CONTACT_SENDER_EMAIL: 'ALGOTECH <onboarding@resend.dev>\r\nBcc: secret-leak@evil.com',
      },
    });
    const data = (await res.json()) as { ok: boolean; code: string };
    const combinedLogs = allLogs.join('\n');

    assert.equal(res.status, 500);
    assert.equal(data.ok, false);
    assert.equal(data.code, 'SERVER_CONFIG_ERROR');
    assert.ok(combinedLogs.includes('"classification":"invalid_sender"'));
    assert.ok(combinedLogs.includes('"providerErrorType":"invalid_format"'));
    assert.equal(combinedLogs.includes('secret-leak@evil.com'), false);
    assert.equal(combinedLogs.includes('onboarding@resend.dev'), false);
    assert.equal(combinedLogs.includes('re_test_mock_secret_key_not_real'), false);
  });

  it('23. rejects oversized payloads (413) and missing required Contact/Quote fields (400)', async () => {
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
    assert.equal(((await oversizedBodyRes.json()) as { code: string }).code, 'PAYLOAD_TOO_LARGE');

    const missingContactRes = await onRequestPost({
      request: makeJsonRequest(validContactBody({ subject: '', message: '' })),
      env: configuredEnv,
    });
    assert.equal(missingContactRes.status, 400);
    assert.equal(((await missingContactRes.json()) as { code: string }).code, 'VALIDATION_ERROR');

    const missingQuoteRes = await onRequestPost({
      request: makeJsonRequest(validQuoteBody({ projectTitle: '', estimatedBudget: '' })),
      env: configuredEnv,
    });
    assert.equal(missingQuoteRes.status, 400);
    assert.equal(((await missingQuoteRes.json()) as { code: string }).code, 'VALIDATION_ERROR');
  });

  it('24. handles empty or non-string optional fields cleanly without crashing', async () => {
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ id: 'mock_optional_1' }), {
        status: 200,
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

  it('25. extracts and redacts provider 400 diagnostics for nested JSON, HTML, and empty responses', async () => {
    const rawSample = 'Failed for inbox@example.com with Bearer re_secret123456789 token';
    const sanitized = sanitizeProviderMessage(rawSample);
    assert.equal(sanitized.includes('inbox@example.com'), false);
    assert.equal(sanitized.includes('re_secret123456789'), false);
    assert.ok(sanitized.includes('[REDACTED_EMAIL]'));
    assert.ok(sanitized.includes('Bearer [REDACTED]'));

    const logged: string[] = [];
    console.error = (msg?: unknown) => logged.push(String(msg));

    // Nested error JSON
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({ error: { name: 'schema_error', message: 'Invalid field reply_to for user@example.com' } }),
        { status: 400, headers: { 'Content-Type': 'application/json' } },
      )) as typeof fetch;

    const nestedRes = await onRequestPost({
      request: makeJsonRequest(validContactBody()),
      env: configuredEnv,
    });
    const nestedJson = (await nestedRes.json()) as { ok: boolean; code: string; message: string };
    assert.equal(nestedRes.status, 502);
    assert.equal(nestedJson.code, 'DELIVERY_REJECTED');
    assert.ok(!nestedJson.message.includes('reply_to'));

    // HTML 400 response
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

    // Empty 400 response (null body with no Content-Type)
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

  it('26. rejects malformed non-JSON 2xx provider response instead of reporting false success', async () => {
    globalThis.fetch = (async () =>
      new Response('<html>Unexpected Proxy Page</html>', {
        status: 200,
        headers: { 'Content-Type': 'text/html' },
      })) as typeof fetch;

    const res = await onRequestPost({
      request: makeJsonRequest(validContactBody()),
      env: configuredEnv,
    });
    const data = (await res.json()) as { ok: boolean; code: string };
    assert.equal(res.status, 502);
    assert.equal(data.ok, false);
    assert.equal(data.code, 'DELIVERY_FAILED');
  });
});
