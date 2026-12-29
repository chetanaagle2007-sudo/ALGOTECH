import { Link } from 'react-router-dom';
import { SeoHead } from '@/components/SeoHead';
import { SITE_CONFIG } from '@/data/site';
import { PublicIntro } from '@/components/layout/PublicIntro';
import { trackBusinessEvent } from '@/lib/analytics';

export function LegalPolicyPage({ title, description, path, sections }: {
  title: string;
  description: string;
  path: string;
  sections: ReadonlyArray<readonly [string, string]>;
}) {
  return (
    <>
      <SeoHead title={title} description={description} path={path} />
      <PublicIntro eyebrow="Legal" title={title} description={description} />
      <div className="mx-auto grid max-w-6xl items-start gap-8 px-5 py-10 sm:px-8 md:grid-cols-[minmax(11rem,1fr)_minmax(0,3fr)] lg:py-14">
        <nav aria-label={`${title} contents`} className="rounded-md border border-line bg-panel p-4 text-sm text-slate-muted md:sticky md:top-24">
          <p className="font-semibold text-ink">On this page</p>
          <ul className="mt-2">
            {sections.map(([heading], index) => <li key={heading}>
              <a href={`#section-${index + 1}`} className="inline-flex min-h-11 items-center hover:text-emerald-bright hover:underline">{heading}</a>
            </li>)}
          </ul>
        </nav>
        <article className="legal-copy min-w-0 space-y-6 leading-relaxed text-slate-muted">
          {sections.map(([heading, copy], index) => <section key={heading} aria-labelledby={`section-${index + 1}`} className="border-t border-line pt-5">
            <h2 id={`section-${index + 1}`} className="font-display text-xl font-semibold text-ink">{heading}</h2>
            <p className="mt-2">{copy}</p>
          </section>)}
          <address className="not-italic">
            <p className="font-medium text-ink">{SITE_CONFIG.businessName} · Individual / Unregistered</p>
            <p>Legal proprietor (verified PAN/KYC): Chetan Namdeo Agale (publicly styled as Chetan Aagle)</p>
            <p>Pune, Maharashtra, India</p>
            {SITE_CONFIG.publicEmail && (
              <a
                href={`mailto:${SITE_CONFIG.publicEmail}`}
                onClick={() => trackBusinessEvent('email_contact_click', { contact_location: 'legal_page' }, path)}
                className="inline-flex min-h-11 items-center break-all text-emerald-bright underline"
              >
                {SITE_CONFIG.publicEmail}
              </a>
            )}
            <div>
              <Link to="/contact" className="inline-flex min-h-11 items-center text-emerald-bright underline">Contact form</Link>
            </div>
          </address>
        </article>
      </div>
    </>
  );
}
