import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import {
  activateAnalyticsIfEligible,
  enforceDisabledWhenNotGranted,
  readStoredConsent,
  withdrawAnalyticsConsent,
  writeStoredConsent,
  type ConsentStatus,
} from '@/lib/analytics';

const emptySubscribe = () => () => {};

interface AnalyticsConsentContextValue {
  consent: ConsentStatus;
  isHydrated: boolean;
  isPreferencesOpen: boolean;
  acceptAnalytics: () => void;
  rejectAnalytics: () => void;
  openPreferences: () => void;
  closePreferences: () => void;
}

const AnalyticsConsentContext = createContext<AnalyticsConsentContextValue | null>(null);

export function AnalyticsConsentProvider({ children }: { children: ReactNode }) {
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const [consent, setConsent] = useState<ConsentStatus>(() => readStoredConsent());
  const [isPreferencesOpen, setIsPreferencesOpen] = useState(false);

  useEffect(() => {
    if (consent !== 'granted') {
      enforceDisabledWhenNotGranted();
    }
  }, [consent]);

  const acceptAnalytics = useCallback(() => {
    writeStoredConsent('granted');
    setConsent('granted');
    setIsPreferencesOpen(false);
    if (typeof window !== 'undefined') {
      activateAnalyticsIfEligible(window.location.pathname);
    }
  }, []);

  const rejectAnalytics = useCallback(() => {
    withdrawAnalyticsConsent();
    setConsent('denied');
    setIsPreferencesOpen(false);
  }, []);

  const openPreferences = useCallback(() => {
    setIsPreferencesOpen(true);
  }, []);

  const closePreferences = useCallback(() => {
    setIsPreferencesOpen(false);
  }, []);

  const value = useMemo<AnalyticsConsentContextValue>(
    () => ({
      consent,
      isHydrated,
      isPreferencesOpen,
      acceptAnalytics,
      rejectAnalytics,
      openPreferences,
      closePreferences,
    }),
    [
      consent,
      isHydrated,
      isPreferencesOpen,
      acceptAnalytics,
      rejectAnalytics,
      openPreferences,
      closePreferences,
    ],
  );

  return (
    <AnalyticsConsentContext.Provider value={value}>
      {children}
    </AnalyticsConsentContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAnalyticsConsent(): AnalyticsConsentContextValue {
  const ctx = useContext(AnalyticsConsentContext);
  if (!ctx) {
    throw new Error('useAnalyticsConsent must be used within AnalyticsConsentProvider');
  }
  return ctx;
}
