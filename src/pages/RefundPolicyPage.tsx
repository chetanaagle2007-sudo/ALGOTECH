import { LegalPolicyPage } from '@/components/layout/LegalPolicyPage';

const sections = [
  [
    "Before work begins",
    "Request cancellation through the Contact form or the agreed project channel. Review considers whether work or approved commitments have already been incurred and what the engagement documents and applicable law require.",
  ],
  [
    "After work begins",
    "Review completed milestones, work in progress and unperformed scope separately. Amounts attributable to unperformed work may be eligible for adjustment or refund. The applicable agreement, delivered work, approved costs and statutory rights guide the outcome.",
  ],
  [
    "Duplicate, failed or pending payments",
    "Include the invoice and provider reference if available. Wait for confirmation before retrying a payment with an uncertain status. A failed checkout can still appear pending at the bank. Confirmed duplicate captures are reviewed against provider records before any refund decision.",
  ],
  [
    "Requests and approved refunds",
    "Submit a request by support email, through the Contact form or through the agreed project channel, with the invoice reference and reason. Do not send card numbers, passwords or OTPs. We confirm the decision, amount and expected processing window for approved refunds. Refunds require review and do not start automatically from this website. Provider and bank timelines vary.",
  ],
] as const;

export default function RefundPolicyPage() {
  return <LegalPolicyPage title="Cancellation & Refund Policy" description="How cancellation, payment discrepancies and refund requests are reviewed." path="/refund-policy" sections={sections} />;
}
