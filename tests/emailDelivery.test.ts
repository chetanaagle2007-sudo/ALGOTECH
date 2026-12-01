import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

import {
  onRequest,
  onRequestPost,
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

function makeJsonRequest(body: unknown, headers: Record<string, string> = {}, method = 'POST'): Request {
  return new Request('https://algotech.example.com/api/submit', {
    method,
    headers: {
      'Content-Type': 'application/json',
      'CF-Connecting-IP': '203.0.113.10',
      ...headers,
    },
    body: method === 'POST' ? JSON.stringify(body) : undefined,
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
  RESEND_API_KEY: 're_test_mock_key_not_real',
  CONTACT_RECIPIENT_EMAIL: 'inbox@example.com',
  CONTACT_SENDER_EMAIL: 'ALGOTECH Website <noreply@example.com>',
};

describe('P1 Email Delivery & Security Suite', () => {
  beforeEach(() => {
    resetRateLimiterForTesting();
    resetDuplicateGuardForTesting();
    globalThis.fetch = originalFetch;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('1. returns 503 INTEGRATION_NOT_CONFIGURED when RESEND_API_KEY is missing', async () => {
    const res = await onRequestPost({
      request: makeJsonRequest(validContactBody()),
      env: { CONTACT_RECIPIENT_EMAIL: 'inbox@example.com' },
    });
    const data = (await res.json()) as { ok: boolean; code: string };
    assert.equal(res.status, 503);
    assert.equal(data.ok, false);
    assert.equal(data.code, 'INTEGRATION_NOT_CONFIGURED');
  });

  it('2. returns 503 INTEGRATION_NOT_CONFIGURED when CONTACT_RECIPIENT_EMAIL is missing', async () => {
    const res = await onRequestPost({
      request: makeJsonRequest(validQuoteBody()),
      env: { RESEND_API_KEY: 're_test_mock_key_not_real' },
    });
    const data = (await res.json()) as { ok: boolean; code: string };
    assert.equal(res.status, 503);
    assert.equal(data.ok, false);
    assert.equal(data.code, 'INTEGRATION_NOT_CONFIGURED');
  });

  it('3. rejects invalid emails and header injection attempts on client and server', async () => {
    const clientErrors = validateContactForm({
      fullName: 'Aarav',
      email: 'not-an-email',
      companyName: '',
      subject: 'Hello',
      message: 'Valid length message content here.',
      websiteHp: '',
    });
    assert.ok(clientErrors.email);

    const serverRes = await onRequestPost({
      request: makeJsonRequest(validContactBody({ email: 'bad@example.com\r\nBcc: attacker@evil.com' })),
      env: configuredEnv,
    });
    const serverData = (await serverRes.json()) as { ok: boolean; code: string };
    assert.equal(serverRes.status, 400);
    assert.equal(serverData.ok, false);
    assert.equal(serverData.code, 'VALIDATION_ERROR');
  });

  it('4. rejects invalid form fields, unsupported services/currencies, and non-POST methods', async () => {
    const quoteErrors = validateQuoteForm({
      fullName: 'A',
      email: 'bad',
      companyName: '',
      country: '',
      serviceRequired: '',
      projectTitle: 'Hi',
      projectDescription: 'Too short',
      currency: 'USD',
      estimatedBudget: '',
      expectedTimeline: '',
      additionalRequirements: '',
      websiteHp: '',
    });
    assert.ok(quoteErrors.fullName && quoteErrors.email && quoteErrors.country && quoteErrors.serviceRequired);

    const badMethodRes = await onRequest({
      request: makeJsonRequest({}, {}, 'GET'),
      env: configuredEnv,
    });
    assert.equal(badMethodRes.status, 405);
    assert.equal(badMethodRes.headers.get('Allow'), 'POST');

    const badServiceRes = await onRequestPost({
      request: makeJsonRequest(validQuoteBody({ serviceRequired: 'Unsupported Service', currency: 'BTC' })),
      env: configuredEnv,
    });
    assert.equal(badServiceRes.status, 400);
    const badServiceData = (await badServiceRes.json()) as { code: string };
    assert.equal(badServiceData.code, 'VALIDATION_ERROR');
  });

  it('5. builds HTML-escaped ALGOTECH Contact email and delivers via Resend', async () => {
    let capturedBody: Record<string, unknown> | null = null;
    let capturedAuthHeader = '';

    globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      capturedAuthHeader = String((init?.headers as Record<string, string>)?.Authorization || '');
      capturedBody = JSON.parse(String(init?.body || '{}')) as Record<string, unknown>;
      return new Response(JSON.stringify({ id: 'mock_email_contact_1' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    const res = await onRequestPost({
      request: makeJsonRequest(
        validContactBody({
          subject: 'Need <script>alert(1)</script> Help',
          message: 'Looking for custom software development with <b>strict</b> security checks.',
        }),
      ),
      env: configuredEnv,
    });

    assert.equal(res.status, 200);
    const data = (await res.json()) as { ok: boolean };
    assert.equal(data.ok, true);
    assert.equal(capturedAuthHeader, 'Bearer re_test_mock_key_not_real');
    assert.ok(capturedBody);
    assert.equal(capturedBody.reply_to, 'aarav@example.com');
    assert.ok(String(capturedBody.subject).startsWith('[ALGOTECH Contact]'));
    assert.ok(!String(capturedBody.html).includes('<script>'));
    assert.ok(String(capturedBody.html).includes('&lt;script&gt;'));
    assert.ok(String(capturedBody.html).includes('Contact Enquiry'));
    assert.ok(String(capturedBody.text).includes('Acme Digital'));
  });

  it('6. builds HTML-escaped ALGOTECH Quote email with all fields and delivers via Resend', async () => {
    let capturedBody: Record<string, unknown> | null = null;

    globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      capturedBody = JSON.parse(String(init?.body || '{}')) as Record<string, unknown>;
      return new Response(JSON.stringify({ id: 'mock_email_quote_1' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    const res = await onRequestPost({
      request: makeJsonRequest(validQuoteBody()),
      env: configuredEnv,
    });

    assert.equal(res.status, 200);
    const data = (await res.json()) as { ok: boolean };
    assert.equal(data.ok, true);
    assert.ok(capturedBody);
    assert.ok(String(capturedBody.subject).includes('[ALGOTECH Quote] AI & Automation'));
    assert.ok(String(capturedBody.html).includes('Project Quote Request'));
    assert.ok(String(capturedBody.html).includes('Northstar Systems'));
    assert.ok(String(capturedBody.html).includes('India'));
    assert.ok(String(capturedBody.html).includes('INR'));
    assert.ok(String(capturedBody.html).includes('1–2 months'));
    assert.ok(String(capturedBody.html).includes('Role-based access and audit logs.'));
    assert.ok(String(capturedBody.text).includes('Automated Document Triage Portal'));
  });

  it('7. masks internal Resend API failures and returns clean 502 DELIVERY_FAILED', async () => {
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ message: 'Internal secret provider trace' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    const res = await onRequestPost({
      request: makeJsonRequest(validContactBody()),
      env: configuredEnv,
    });

    assert.equal(res.status, 502);
    const data = (await res.json()) as { ok: boolean; code: string; message: string };
    assert.equal(data.ok, false);
    assert.equal(data.code, 'DELIVERY_FAILED');
    assert.ok(!data.message.includes('Internal secret provider trace'));
  });

  it('8. handles upstream network errors cleanly on both server and client', async () => {
    globalThis.fetch = (async () => {
      throw new Error('ECONNREFUSED upstream');
    }) as typeof fetch;

    const serverRes = await onRequestPost({
      request: makeJsonRequest(validContactBody()),
      env: configuredEnv,
    });
    assert.equal(serverRes.status, 502);
    const serverData = (await serverRes.json()) as { ok: boolean; code: string };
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

  it('9. blocks duplicate client submissions and rate-limits rapid IP bursts', async () => {
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ ok: true, message: 'Delivered' }), {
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

    // Server IP rate limit (max 5 per 60s)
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
    const rateLimitedData = (await rateLimitedRes.json()) as { code: string };
    assert.equal(rateLimitedData.code, 'RATE_LIMITED');
  });

  it('10. rejects spam honeypot submissions and instant bot submissions', async () => {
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
  });

  it('11. completes end-to-end client -> server -> mocked Resend success flow', async () => {
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url === '/api/submit') {
        return onRequestPost({
          request: new Request('https://algotech.example.com/api/submit', {
            method: 'POST',
            headers: init?.headers,
            body: init?.body,
          }),
          env: configuredEnv,
        });
      }
      if (url === 'https://api.resend.com/emails') {
        return new Response(JSON.stringify({ id: 'mock_e2e_123' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      throw new Error(`Unexpected URL: ${url}`);
    }) as typeof fetch;

    const contactSuccess = await submitContactEnquiry(
      {
        fullName: 'Aarav Mehta',
        email: 'aarav@example.com',
        companyName: 'Acme Digital',
        subject: 'End-to-end verification',
        message: 'Testing end-to-end contact enquiry flow with mocked Resend provider.',
        websiteHp: '',
      },
      3000,
    );
    assert.equal(contactSuccess.ok, true);
    assert.ok(contactSuccess.message.includes('delivered'));

    const escaped = escapeHtml(`<img src=x onerror="alert('xss')"> & "test"`);
    assert.equal(escaped, '&lt;img src=x onerror=&quot;alert(&#39;xss&#39;)&quot;&gt; &amp; &quot;test&quot;');

    const contactRendered = buildContactEmail({
      fullName: 'Test User',
      email: 'test@example.com',
      subject: 'Line1\r\nBcc:evil@example.com',
      message: 'Hello world',
      submittedAtIso: '2026-12-01T12:00:00.000Z',
    });
    assert.ok(!/[\r\n]/.test(contactRendered.subject));

    const quoteRendered = buildQuoteEmail({
      fullName: 'Test User',
      email: 'test@example.com',
      country: 'India',
      serviceRequired: 'Web Application',
      projectTitle: 'Portal\nBcc:evil@example.com',
      projectDescription: 'Detailed project scope.',
      currency: 'INR',
      estimatedBudget: '₹1,50,000 – ₹5,00,000',
      expectedTimeline: '1–2 months',
      submittedAtIso: '2026-12-01T12:00:00.000Z',
    });
    assert.ok(!/[\r\n]/.test(quoteRendered.subject));
  });
});
