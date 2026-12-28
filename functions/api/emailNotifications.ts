import { outboundPaused, type OutboundEnv } from '../_lib/outbound.ts';
import {
  createBrevoEmailProvider,
  isSafeEmailAddress,
  parseSenderConfig,
  stripWrappingQuotes,
  type EmailDeliveryFailure,
  type EmailParticipant,
  type EmailProvider,
} from './emailService.ts';
import {
  buildContactEmail,
  buildQuoteEmail,
  buildTransactionalNotificationEmail,
  stripHeaderBreaks,
  type ContactEmailData,
  type QuoteEmailData,
  type RenderedEmail,
} from './emailTemplates.ts';

export interface NotificationEnv extends OutboundEnv {
  BREVO_API_KEY?: string;
  CONTACT_SENDER_EMAIL?: string;
  CONTACT_RECIPIENT_EMAIL?: string;
}

export interface NotificationSendResult {
  sent: boolean;
  skipped: boolean;
  messageId?: string;
  providerStatus?: number;
  failure?: EmailDeliveryFailure;
  configError?: 'missing_config' | 'invalid_sender' | 'invalid_recipient';
  reasonDetail?: string;
}

/**
 * Resolves configured Brevo credentials and sender configuration safely without exposing secrets.
 */
function resolveEmailDispatchConfig(env: NotificationEnv):
  | { ok: true; apiKey: string; sender: EmailParticipant }
  | { ok: false; code: 'missing_config' | 'invalid_sender'; detail?: string } {
  const apiKey = stripWrappingQuotes(env.BREVO_API_KEY);
  const hasSender =
    Boolean(stripWrappingQuotes(env.CONTACT_SENDER_EMAIL)) ||
    (typeof env.CONTACT_SENDER_EMAIL === 'string' && /[\r\n]/.test(env.CONTACT_SENDER_EMAIL));

  if (!apiKey || !hasSender) {
    return { ok: false, code: 'missing_config' };
  }

  const parsedSender = parseSenderConfig(env.CONTACT_SENDER_EMAIL);
  if (!parsedSender.valid) {
    return { ok: false, code: 'invalid_sender', detail: parsedSender.reason };
  }

  return {
    ok: true,
    apiKey,
    sender: {
      email: parsedSender.email,
      ...(parsedSender.name ? { name: parsedSender.name } : {}),
    },
  };
}

async function dispatchRenderedEmail(params: {
  env: NotificationEnv;
  recipient: EmailParticipant;
  replyTo?: EmailParticipant;
  rendered: RenderedEmail;
  correlationId: string;
  formType?: string;
  provider?: EmailProvider;
}): Promise<NotificationSendResult> {
  if (outboundPaused(params.env)) return { sent: false, skipped: true };
  const cleanRecipient = stripWrappingQuotes(params.recipient.email);
  if (!cleanRecipient) {
    return { sent: false, skipped: true, configError: 'missing_config' };
  }
  if (!isSafeEmailAddress(cleanRecipient)) {
    return { sent: false, skipped: false, configError: 'invalid_recipient' };
  }

  const resolved = resolveEmailDispatchConfig(params.env);
  if (!resolved.ok) {
    if (resolved.code === 'missing_config') {
      return { sent: false, skipped: true, configError: 'missing_config' };
    }
    return {
      sent: false,
      skipped: false,
      configError: 'invalid_sender',
      reasonDetail: resolved.detail,
    };
  }

  const provider = params.provider ?? createBrevoEmailProvider({ apiKey: resolved.apiKey });
  const deliveryResult = await provider.sendEmail({
    sender: resolved.sender,
    recipient: {
      email: stripHeaderBreaks(cleanRecipient),
      ...(params.recipient.name ? { name: stripHeaderBreaks(params.recipient.name) } : {}),
    },
    replyTo: params.replyTo
      ? {
          email: stripHeaderBreaks(params.replyTo.email),
          ...(params.replyTo.name ? { name: stripHeaderBreaks(params.replyTo.name) } : {}),
        }
      : undefined,
    subject: stripHeaderBreaks(params.rendered.subject),
    html: params.rendered.html,
    text: params.rendered.text,
    correlationId: params.correlationId,
    formType: params.formType,
  });

  if ('code' in deliveryResult) {
    return {
      sent: false,
      skipped: false,
      providerStatus: deliveryResult.providerStatus,
      failure: deliveryResult,
    };
  }

  return {
    sent: true,
    skipped: false,
    messageId: deliveryResult.messageId,
    providerStatus: deliveryResult.providerStatus,
  };
}

export async function sendContactEnquiry(params: {
  env: NotificationEnv;
  data: ContactEmailData;
  correlationId: string;
  provider?: EmailProvider;
}): Promise<NotificationSendResult> {
  const recipientEmail = stripWrappingQuotes(params.env.CONTACT_RECIPIENT_EMAIL);
  return dispatchRenderedEmail({
    env: params.env,
    recipient: { email: recipientEmail },
    replyTo: { email: params.data.email, name: params.data.fullName },
    rendered: buildContactEmail(params.data),
    correlationId: params.correlationId,
    formType: 'contact',
    provider: params.provider,
  });
}

export async function sendQuoteEnquiry(params: {
  env: NotificationEnv;
  data: QuoteEmailData;
  correlationId: string;
  provider?: EmailProvider;
}): Promise<NotificationSendResult> {
  const recipientEmail = stripWrappingQuotes(params.env.CONTACT_RECIPIENT_EMAIL);
  return dispatchRenderedEmail({
    env: params.env,
    recipient: { email: recipientEmail },
    replyTo: { email: params.data.email, name: params.data.fullName },
    rendered: buildQuoteEmail(params.data),
    correlationId: params.correlationId,
    formType: 'quote',
    provider: params.provider,
  });
}

export async function sendAccountNotification(params: {
  env: NotificationEnv;
  recipientEmail: string;
  recipientName?: string;
  eventLabel: string;
  summary: string;
  portalUrl?: string;
  correlationId: string;
  provider?: EmailProvider;
}): Promise<NotificationSendResult> {
  const rendered = buildTransactionalNotificationEmail({
    subject: `[ALGOTECH Account] ${params.eventLabel}`,
    badge: 'Account Update',
    heading: params.eventLabel,
    intro: 'An important account update was recorded on your ALGOTECH portal.',
    rows: [
      { label: 'Event', value: params.eventLabel },
      { label: 'Account', value: params.recipientName || params.recipientEmail },
    ],
    bodyTitle: 'Details',
    bodyText: params.summary,
    actionUrl: params.portalUrl,
    actionLabel: 'Open ALGOTECH Portal',
    timestampIso: new Date().toISOString(),
  });

  return dispatchRenderedEmail({
    env: params.env,
    recipient: { email: params.recipientEmail, name: params.recipientName },
    rendered,
    correlationId: params.correlationId,
    formType: 'account_notification',
    provider: params.provider,
  });
}

export async function sendNewMessageNotification(params: {
  env: NotificationEnv;
  recipientEmail: string;
  recipientName?: string;
  senderDisplayName: string;
  conversationTitle: string;
  previewText: string;
  portalUrl?: string;
  correlationId: string;
  provider?: EmailProvider;
}): Promise<NotificationSendResult> {
  const rendered = buildTransactionalNotificationEmail({
    subject: `[ALGOTECH Message] New message in "${params.conversationTitle}"`,
    badge: 'New Message',
    heading: 'New Portal Message Received',
    intro: `${params.senderDisplayName} sent a new message in your ALGOTECH workspace.`,
    rows: [
      { label: 'Conversation', value: params.conversationTitle },
      { label: 'From', value: params.senderDisplayName },
    ],
    bodyTitle: 'Message Preview',
    bodyText: params.previewText.slice(0, 320),
    actionUrl: params.portalUrl,
    actionLabel: 'Reply in Portal',
    timestampIso: new Date().toISOString(),
  });

  return dispatchRenderedEmail({
    env: params.env,
    recipient: { email: params.recipientEmail, name: params.recipientName },
    rendered,
    correlationId: params.correlationId,
    formType: 'message_notification',
    provider: params.provider,
  });
}

export async function sendProposalNotification(params: {
  env: NotificationEnv;
  recipientEmail: string;
  recipientName?: string;
  proposalTitle: string;
  version: number;
  statusLabel: string;
  summary: string;
  portalUrl?: string;
  correlationId: string;
  provider?: EmailProvider;
}): Promise<NotificationSendResult> {
  const rendered = buildTransactionalNotificationEmail({
    subject: `[ALGOTECH Proposal] ${params.proposalTitle} (${params.statusLabel})`,
    badge: 'Proposal Update',
    heading: `${params.proposalTitle} — ${params.statusLabel}`,
    intro: 'A proposal update is available in your ALGOTECH workspace.',
    rows: [
      { label: 'Proposal', value: params.proposalTitle },
      { label: 'Version', value: `v${params.version}` },
      { label: 'Status', value: params.statusLabel },
    ],
    bodyTitle: 'Summary',
    bodyText: params.summary,
    actionUrl: params.portalUrl,
    actionLabel: 'Review Proposal',
    timestampIso: new Date().toISOString(),
  });

  return dispatchRenderedEmail({
    env: params.env,
    recipient: { email: params.recipientEmail, name: params.recipientName },
    rendered,
    correlationId: params.correlationId,
    formType: 'proposal_notification',
    provider: params.provider,
  });
}

export async function sendProjectUpdateNotification(params: {
  env: NotificationEnv;
  recipientEmail: string;
  recipientName?: string;
  projectTitle: string;
  statusLabel: string;
  updateSummary: string;
  portalUrl?: string;
  correlationId: string;
  provider?: EmailProvider;
}): Promise<NotificationSendResult> {
  const rendered = buildTransactionalNotificationEmail({
    subject: `[ALGOTECH Project] ${params.projectTitle} — ${params.statusLabel}`,
    badge: 'Project Update',
    heading: `${params.projectTitle}`,
    intro: 'Your project status or milestone tracking has been updated.',
    rows: [
      { label: 'Project', value: params.projectTitle },
      { label: 'Current Status', value: params.statusLabel },
    ],
    bodyTitle: 'Update Summary',
    bodyText: params.updateSummary,
    actionUrl: params.portalUrl,
    actionLabel: 'View Project Workspace',
    timestampIso: new Date().toISOString(),
  });

  return dispatchRenderedEmail({
    env: params.env,
    recipient: { email: params.recipientEmail, name: params.recipientName },
    rendered,
    correlationId: params.correlationId,
    formType: 'project_notification',
    provider: params.provider,
  });
}

export async function sendInvoiceNotification(params: {
  env: NotificationEnv;
  recipientEmail: string;
  recipientName?: string;
  invoiceNumber: string;
  amountFormatted: string;
  dueDate: string;
  portalUrl?: string;
  correlationId: string;
  provider?: EmailProvider;
}): Promise<NotificationSendResult> {
  const rendered = buildTransactionalNotificationEmail({
    subject: `[ALGOTECH Invoice] ${params.invoiceNumber} — ${params.amountFormatted}`,
    badge: 'Invoice Issued',
    heading: `Invoice ${params.invoiceNumber}`,
    intro: 'A new invoice has been generated for your project.',
    rows: [
      { label: 'Invoice Number', value: params.invoiceNumber },
      { label: 'Amount Due', value: params.amountFormatted },
      { label: 'Due Date', value: params.dueDate },
    ],
    actionUrl: params.portalUrl,
    actionLabel: 'View Invoice',
    timestampIso: new Date().toISOString(),
  });

  return dispatchRenderedEmail({
    env: params.env,
    recipient: { email: params.recipientEmail, name: params.recipientName },
    rendered,
    correlationId: params.correlationId,
    formType: 'invoice_notification',
    provider: params.provider,
  });
}

export async function sendPaymentNotification(params: {
  env: NotificationEnv;
  recipientEmail: string;
  recipientName?: string;
  invoiceNumber: string;
  amountFormatted: string;
  paymentStatusLabel: string;
  referenceId: string;
  portalUrl?: string;
  correlationId: string;
  provider?: EmailProvider;
}): Promise<NotificationSendResult> {
  const rendered = buildTransactionalNotificationEmail({
    subject: `[ALGOTECH Payment] ${params.invoiceNumber} — ${params.paymentStatusLabel}`,
    badge: 'Payment Update',
    heading: `Payment ${params.paymentStatusLabel}`,
    intro: 'A verified payment status update has been recorded for your invoice.',
    rows: [
      { label: 'Invoice Number', value: params.invoiceNumber },
      { label: 'Amount', value: params.amountFormatted },
      { label: 'Payment Status', value: params.paymentStatusLabel },
      { label: 'Reference', value: params.referenceId },
    ],
    actionUrl: params.portalUrl,
    actionLabel: 'View Receipt',
    timestampIso: new Date().toISOString(),
  });

  return dispatchRenderedEmail({
    env: params.env,
    recipient: { email: params.recipientEmail, name: params.recipientName },
    rendered,
    correlationId: params.correlationId,
    formType: 'payment_notification',
    provider: params.provider,
  });
}
