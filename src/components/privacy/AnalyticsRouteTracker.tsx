import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAnalyticsConsent } from '@/contexts/AnalyticsConsentContext';
import { isEligiblePublicAnalyticsRoute, trackPageView } from '@/lib/analytics';

export function AnalyticsRouteTracker() {
  const { pathname } = useLocation();
  const { consent } = useAnalyticsConsent();

  useEffect(() => {
    if (consent !== 'granted') return;
    if (!isEligiblePublicAnalyticsRoute(pathname)) return;
    trackPageView(pathname, document.title, document.referrer);
  }, [pathname, consent]);

  return null;
}
