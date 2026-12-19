import { LegalPolicyPage } from '@/components/layout/LegalPolicyPage';

const sections = [
  ['Website operations', 'Cloudflare serves the website and may process request and network information to deliver and protect it. The site loads typefaces from Google Fonts.'],
  ['Enquiries and support', 'If you email us, we use your contact details, message and relevant references to respond, review project requests or support an engagement. Email is handled through Gmail. Share only the information needed for your request.'],
  ['Retention and requests', 'We retain correspondence as needed for enquiries, engagement delivery, security, disputes and applicable obligations. Contact us using the email below to request access, correction or deletion or raise a privacy concern. We may need to verify your request.'],
] as const;

export default function PrivacyPolicyPage() {
  return <LegalPolicyPage title="Privacy Policy" description="How ALGOTECH Technologies handles website and enquiry information." path="/privacy-policy" sections={sections} />;
}
