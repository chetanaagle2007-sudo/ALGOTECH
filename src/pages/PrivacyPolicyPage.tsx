import { LegalPolicyPage } from '@/components/layout/LegalPolicyPage';

const sections = [
  [
    "Enquiries and quotes",
    "We record the contact and organisation details, project requirements, budget and timeline you submit. We use them to assess and reply to the request and, where appropriate, link it to a client engagement.",
  ],
  [
    "Client accounts and sessions",
    "Supabase Auth handles account credentials, confirmation and recovery. The browser stores authentication session data to keep you signed in. On shared devices, sign out when finished. Account profiles and roles help determine access to the workspace.",
  ],
  [
    "Projects, documents and billing",
    "We process project details, files, messages, proposals and decisions, invoices, and payment and refund references to deliver work and maintain business records. Some documents are restricted to assigned users. Share only information needed for the work.",
  ],
  [
    "Security and abuse prevention",
    "Infrastructure may process network and request information. Enquiry rate-limit tracking uses a keyed identifier derived from the requester. Application audit records document selected administrative and financial actions. Access checks, private file storage and encrypted connections reduce risk, but no system can guarantee absolute security.",
  ],
  [
    "Optional website analytics and cookies",
    "With your explicit consent, ALGOTECH uses Google Analytics 4 (measurement ID G-Y5QQELNQ26) with Google Basic Consent Mode solely on public pages of the canonical production site (algotech-website.pages.dev). No analytics script loads before you select Accept Analytics, and rejecting or withdrawing consent prevents collection and clears first-party analytics cookies. Advertising storage, remarketing, Google Signals, and ad personalization signals remain disabled. Analytics is never loaded on localhost, Preview environments, client or administrator portals, authentication routes, or payment pages. URLs, query parameters, referrers, and titles are sanitized before transmission, and form contents, credentials, payment details, and personal client records are never sent. You can update or withdraw your choice at any time via Privacy & Analytics in the footer.",
  ],
  [
    "Service providers and international processing",
    "Cloudflare serves the site and handles requests. Supabase provides database, authentication and private Storage. Brevo may deliver Auth email through configured SMTP and application notifications when those delivery paths are enabled. Google provides Google Analytics 4 strictly on public production pages after visitor consent. Razorpay handles checkout when enabled. ALGOTECH records payment references and outcomes, while card details entered in Razorpay Checkout are handled by Razorpay. Providers may process data outside India depending on their setup and service locations.",
  ],
  [
    "Retention and deletion",
    "We retain information as needed for enquiries, engagement delivery, security, accounting, disputes and applicable obligations. Deletion may be limited by required transaction records, security history or backup retention. Contact us about what can be removed for your account or engagement.",
  ],
  [
    "Requests and grievances",
    "Contact ALGOTECH Technologies by support email or through the Contact form to request access, correction or deletion, raise a privacy concern or withdraw consent where processing relies on it. We may ask for information needed to verify the request. Available rights and exceptions depend on applicable law. Keep passwords, payment credentials and sensitive files out of the form.",
  ],
] as const;

export default function PrivacyPolicyPage() {
  return <LegalPolicyPage title="Privacy Policy" description="How ALGOTECH handles enquiry, account, project and payment information." path="/privacy-policy" sections={sections} />;
}
