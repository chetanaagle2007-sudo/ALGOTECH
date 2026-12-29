import { useEffect, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { AnalyticsConsentBanner } from '@/components/privacy/AnalyticsConsentBanner';
import { AnalyticsRouteTracker } from '@/components/privacy/AnalyticsRouteTracker';

interface LayoutProps {
  children: ReactNode;
}

/**
 * Shared application shell with skip-link accessibility, sticky header, and footer.
 */
export function Layout({ children }: LayoutProps) {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const targetId = hash.slice(1);
      const targetEl = document.getElementById(targetId);
      if (targetEl) {
        targetEl.scrollIntoView();
        return;
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname, hash]);

  return (
    <div className="flex min-h-screen flex-col bg-[#090B10] text-[#F8FAFC]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#10B981] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#05130E]"
      >
        Skip to main content
      </a>
      <Navbar />
      <main id="main-content" tabIndex={-1} className="flex-1">
        {children}
      </main>
      <Footer />
      <AnalyticsRouteTracker />
      <AnalyticsConsentBanner />
    </div>
  );
}
