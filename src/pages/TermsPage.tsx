import { LegalPolicyPage } from '@/components/layout/LegalPolicyPage';

const sections = [
  [
    "Business and website use",
    "ALGOTECH Technologies (Individual / Unregistered; legal proprietor: Chetan Namdeo Agale, publicly styled as Chetan Aagle) is an independent software development business based in Pune, Maharashtra, India. Portfolio demonstrations are independently developed engineering work. Use the website lawfully and respect access controls and other users’ information.",
  ],
  [
    "Quotes and electronic acceptance",
    "An enquiry or estimate starts a discussion. Review the scope and commercial terms before accepting a proposal. The client workspace records a signed-in client’s decision against the exact proposal version and stores its timestamp. Any additional signature or statement of work requirement remains applicable under the engagement terms.",
  ],
  [
    "Scope, milestones and client responsibilities",
    "The accepted proposal or statement of work should identify deliverables, milestones, acceptance criteria, dependencies and responsibilities. Provide timely access, materials you may lawfully share, and feedback. Agree additional or changed work and its effect on cost and timing before proceeding.",
  ],
  [
    "Payments, delays and termination",
    "Payment amounts, currency, due dates and milestone triggers follow the engagement documents and invoices. ALGOTECH Technologies is not registered for GST and does not charge GST. Promptly raise discrepancies. If dependencies or delays arise, discuss revised commitments in writing. Cancellation, payment adjustments and termination follow the engagement documents and applicable rights.",
  ],
  [
    "Source code, licensing and confidentiality",
    "Ownership, handover, permitted reuse and licensing of source code, design assets and other materials follow the engagement documents. Third-party and open-source components keep their applicable licences. Handle shared confidential information under the engagement terms and any applicable NDA.",
  ],
  [
    "Support, disputes and statutory rights",
    "Maintenance, service levels and ongoing support apply as agreed for the engagement. Raise disputes through the support email, Contact form or channel in your agreement. Applicable law, the agreed dispute process and any mandatory statutory rights continue to apply.",
  ],
] as const;

export default function TermsPage() {
  return <LegalPolicyPage title="Terms & Conditions" description="Terms for using the ALGOTECH website and agreeing software engagements." path="/terms" sections={sections} />;
}
