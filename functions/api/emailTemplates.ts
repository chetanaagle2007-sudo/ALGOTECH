export interface ContactEmailData {
  fullName: string;
  email: string;
  companyName?: string;
  subject: string;
  message: string;
  submittedAtIso: string;
}

export interface QuoteEmailData {
  fullName: string;
  email: string;
  companyName?: string;
  country: string;
  serviceRequired: string;
  projectTitle: string;
  projectDescription: string;
  currency: string;
  estimatedBudget: string;
  expectedTimeline: string;
  additionalRequirements?: string;
  submittedAtIso: string;
}

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

/**
 * Escapes HTML special characters to neutralize XSS or markup injection in HTML emails.
 */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Ensures header values contain no CR/LF characters to prevent email-header injection.
 */
export function stripHeaderBreaks(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function formatReadableTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return `${date.toUTCString()} (${iso})`;
}

function renderRowsHtml(rows: Array<{ label: string; value: string }>): string {
  return rows
    .map(
      ({ label, value }) => `
        <tr>
          <td style="padding:10px 14px;border-bottom:1px solid #1E293B;width:190px;vertical-align:top;font-size:13px;font-weight:600;color:#94A3B8;">
            ${escapeHtml(label)}
          </td>
          <td style="padding:10px 14px;border-bottom:1px solid #1E293B;vertical-align:top;font-size:14px;color:#F8FAFC;word-break:break-word;">
            ${escapeHtml(value)}
          </td>
        </tr>`,
    )
    .join('');
}

/**
 * Validates that an action URL is a safe HTTPS URL (no control characters or dangerous schemes).
 */
export function safeHttpsActionUrl(value?: string): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  for (let i = 0; i < trimmed.length; i += 1) {
    const code = trimmed.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return null;
    return parsed.href;
  } catch {
    return null;
  }
}

function renderEmailShell(params: {
  badge: string;
  heading: string;
  intro: string;
  rows: Array<{ label: string; value: string }>;
  blocks: Array<{ title: string; body: string }>;
  action?: { label: string; url: string };
  footerNote?: string;
  submittedAt: string;
}): string {
  const rowsHtml = renderRowsHtml(params.rows);
  const blocksHtml = params.blocks
    .map(
      ({ title, body }) => `
        <div style="margin-top:20px;border:1px solid #1E293B;border-radius:10px;background-color:#090B10;padding:16px;">
          <div style="font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#34D399;margin-bottom:8px;">
            ${escapeHtml(title)}
          </div>
          <div style="font-size:14px;line-height:1.65;color:#F8FAFC;white-space:pre-wrap;word-break:break-word;">${escapeHtml(body)}</div>
        </div>`,
    )
    .join('');

  const actionHtml = params.action
    ? `
        <div style="margin-top:22px;">
          <a href="${escapeHtml(params.action.url)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:11px 20px;border-radius:8px;background-color:#10B981;color:#052E1F;font-size:14px;font-weight:700;text-decoration:none;">
            ${escapeHtml(params.action.label)}
          </a>
          <div style="margin-top:10px;font-size:12px;line-height:1.5;color:#94A3B8;word-break:break-all;">
            Or open: ${escapeHtml(params.action.url)}
          </div>
        </div>`
    : '';

  const footerNote = params.footerNote || 'Sent via website enquiry pipeline.';

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(params.heading)}</title>
  </head>
  <body style="margin:0;padding:24px 12px;background-color:#090B10;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#F8FAFC;">
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:640px;margin:0 auto;border:1px solid #1E293B;border-radius:14px;overflow:hidden;background-color:#101827;">
      <tr>
        <td style="padding:24px 28px;background-color:#090B10;border-bottom:1px solid #1E293B;">
          <div style="font-size:18px;font-weight:700;letter-spacing:0.08em;color:#F8FAFC;">
            ALGO<span style="color:#34D399;">TECH</span>
          </div>
          <div style="margin-top:10px;display:inline-block;padding:4px 10px;border-radius:999px;border:1px solid #10B981;background-color:#0B2922;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#34D399;">
            ${escapeHtml(params.badge)}
          </div>
          <h1 style="margin:12px 0 6px;font-size:22px;line-height:1.25;color:#F8FAFC;">
            ${escapeHtml(params.heading)}
          </h1>
          <p style="margin:0;font-size:14px;line-height:1.5;color:#94A3B8;">
            ${escapeHtml(params.intro)}
          </p>
        </td>
      </tr>
      <tr>
        <td style="padding:24px 28px;">
          <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border:1px solid #1E293B;border-radius:10px;border-collapse:collapse;background-color:#090B10;">
            ${rowsHtml}
          </table>
          ${blocksHtml}
          ${actionHtml}
          <p style="margin:22px 0 0;font-size:12px;color:#94A3B8;">
            Submitted: ${escapeHtml(params.submittedAt)}
          </p>
        </td>
      </tr>
      <tr>
        <td style="padding:16px 28px;background-color:#090B10;border-top:1px solid #1E293B;font-size:12px;color:#94A3B8;">
          ALGOTECH — Turning Ideas Into Intelligent Software. ${escapeHtml(footerNote)}
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function buildContactEmail(data: ContactEmailData): RenderedEmail {
  const safeSubject = stripHeaderBreaks(data.subject);
  const formattedTime = formatReadableTimestamp(data.submittedAtIso);

  const rows: Array<{ label: string; value: string }> = [
    { label: 'Enquiry Type', value: 'Contact Us' },
    { label: 'Full Name', value: data.fullName },
    { label: 'Email Address', value: data.email },
    { label: 'Company Name', value: data.companyName || 'Not provided' },
    { label: 'Subject', value: safeSubject },
  ];

  const html = renderEmailShell({
    badge: 'Contact Enquiry',
    heading: 'New Contact Message Received',
    intro: 'A visitor submitted an enquiry through the ALGOTECH Contact Us page.',
    rows,
    blocks: [{ title: 'Message', body: data.message }],
    submittedAt: formattedTime,
  });

  const text = [
    'ALGOTECH — NEW CONTACT ENQUIRY',
    '==============================',
    'Enquiry Type: Contact Us',
    `Full Name: ${data.fullName}`,
    `Email Address: ${data.email}`,
    `Company Name: ${data.companyName || 'Not provided'}`,
    `Subject: ${safeSubject}`,
    `Submitted At: ${formattedTime}`,
    '',
    'Message:',
    data.message,
  ].join('\n');

  return {
    subject: `[ALGOTECH Contact] ${safeSubject}`.slice(0, 200),
    html,
    text,
  };
}

export function buildQuoteEmail(data: QuoteEmailData): RenderedEmail {
  const safeService = stripHeaderBreaks(data.serviceRequired);
  const safeTitle = stripHeaderBreaks(data.projectTitle);
  const formattedTime = formatReadableTimestamp(data.submittedAtIso);

  const rows: Array<{ label: string; value: string }> = [
    { label: 'Enquiry Type', value: 'Request a Quote' },
    { label: 'Full Name', value: data.fullName },
    { label: 'Business Email', value: data.email },
    { label: 'Company Name', value: data.companyName || 'Not provided' },
    { label: 'Country', value: data.country },
    { label: 'Service Required', value: safeService },
    { label: 'Project Title', value: safeTitle },
    { label: 'Estimated Budget', value: `${data.currency} — ${data.estimatedBudget}` },
    { label: 'Expected Timeline', value: data.expectedTimeline },
  ];

  const blocks: Array<{ title: string; body: string }> = [
    { title: 'Project Description', body: data.projectDescription },
  ];
  if (data.additionalRequirements) {
    blocks.push({ title: 'Additional Requirements', body: data.additionalRequirements });
  }

  const html = renderEmailShell({
    badge: 'Project Quote Request',
    heading: `New Quote Request: ${safeTitle}`,
    intro: 'A prospective client submitted project specifications through the ALGOTECH Request a Quote form.',
    rows,
    blocks,
    submittedAt: formattedTime,
  });

  const textLines = [
    'ALGOTECH — NEW PROJECT QUOTE REQUEST',
    '====================================',
    'Enquiry Type: Request a Quote',
    `Full Name: ${data.fullName}`,
    `Business Email: ${data.email}`,
    `Company Name: ${data.companyName || 'Not provided'}`,
    `Country: ${data.country}`,
    `Service Required: ${safeService}`,
    `Project Title: ${safeTitle}`,
    `Estimated Budget: ${data.currency} — ${data.estimatedBudget}`,
    `Expected Timeline: ${data.expectedTimeline}`,
    `Submitted At: ${formattedTime}`,
    '',
    'Project Description:',
    data.projectDescription,
  ];

  if (data.additionalRequirements) {
    textLines.push('', 'Additional Requirements:', data.additionalRequirements);
  }

  return {
    subject: `[ALGOTECH Quote] ${safeService} — ${safeTitle}`.slice(0, 200),
    html,
    text: textLines.join('\n'),
  };
}

export interface NotificationEmailData {
  subject: string;
  badge: string;
  heading: string;
  intro: string;
  rows: Array<{ label: string; value: string }>;
  bodyTitle?: string;
  bodyText?: string;
  actionUrl?: string;
  actionLabel?: string;
  timestampIso: string;
}

/**
 * Builds branded HTML and plain-text transactional emails for portal and billing notifications.
 */
export function buildTransactionalNotificationEmail(data: NotificationEmailData): RenderedEmail {
  const safeSubject = stripHeaderBreaks(data.subject);
  const formattedTime = formatReadableTimestamp(data.timestampIso);
  const blocks: Array<{ title: string; body: string }> = [];

  if (data.bodyText) {
    blocks.push({
      title: data.bodyTitle || 'Details',
      body: data.bodyText,
    });
  }
  let action: { label: string; url: string } | undefined;
  if (data.actionUrl) {
    const safeUrl = safeHttpsActionUrl(data.actionUrl);
    if (safeUrl) {
      action = {
        label: data.actionLabel || 'Open in Portal',
        url: safeUrl,
      };
    } else {
      blocks.push({
        title: data.actionLabel || 'Portal Link',
        body: data.actionUrl,
      });
    }
  }

  const html = renderEmailShell({
    badge: data.badge,
    heading: data.heading,
    intro: data.intro,
    rows: data.rows,
    blocks,
    action,
    footerNote: 'Sent via ALGOTECH Client Portal notification service.',
    submittedAt: formattedTime,
  });

  const textLines = [
    `ALGOTECH — ${stripHeaderBreaks(data.heading).toUpperCase()}`,
    '==========================================',
    data.intro,
    '',
    ...data.rows.map((r) => `${r.label}: ${r.value}`),
    `Timestamp: ${formattedTime}`,
  ];

  if (data.bodyText) {
    textLines.push('', `${data.bodyTitle || 'Details'}:`, data.bodyText);
  }
  if (data.actionUrl) {
    textLines.push('', `${data.actionLabel || 'Open in Portal'}: ${data.actionUrl}`);
  }

  return {
    subject: safeSubject.slice(0, 200),
    html,
    text: textLines.join('\n'),
  };
}
