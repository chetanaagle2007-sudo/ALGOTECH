import { Mail } from 'lucide-react';
import { SeoHead } from '@/components/SeoHead';
import { PublicIntro } from '@/components/layout/PublicIntro';
import { LinkButton } from '@/components/ui/Button';
import { SITE_CONFIG } from '@/data/site';

export default function ContactPage() {
  return (
    <>
      <SeoHead title="Contact" description="Contact ALGOTECH Technologies for project enquiries and customer support." path="/contact" />
      <PublicIntro eyebrow="Contact" title="Talk to ALGOTECH Technologies" description="Get in touch about a project, an existing engagement or a support request." />
      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
        <div className="max-w-xl rounded-lg border border-line bg-panel p-6">
          <h2 className="font-display text-xl font-semibold text-ink">Email us</h2>
          <a href={`mailto:${SITE_CONFIG.publicEmail}`} className="mt-2 inline-flex min-h-11 max-w-full items-center gap-2 break-all text-emerald-bright underline">
            <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
            {SITE_CONFIG.publicEmail}
          </a>
          <p className="mt-3 text-slate-muted">For support, include a brief description and any relevant reference. Keep passwords, payment credentials and confidential files out of your first email.</p>
          <p className="mt-3 text-slate-muted">Pune, Maharashtra, India</p>
          <LinkButton to="/quote" variant="secondary" className="mt-6">Project enquiry guide</LinkButton>
        </div>
      </section>
    </>
  );
}
