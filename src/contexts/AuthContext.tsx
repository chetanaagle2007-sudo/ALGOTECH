import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { SITE_CONFIG } from '@/data/site';
import { apiFetch } from '@/lib/platformApi';
import { getSupabaseClient, isSupabaseBrowserConfigured } from '@/lib/supabaseClient';

export type PortalRole = 'client' | 'admin';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  company_name: string;
  phone: string;
  country: string;
  timezone: string;
}

interface AuthContextValue {
  configured: boolean;
  loading: boolean;
  user: User | null;
  session: Session | null;
  profile: UserProfile | null;
  role: PortalRole | null;
  unreadNotifications: number;
  refreshProfile: () => Promise<void>;
  refreshNotificationsCount: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (params: {
    email: string;
    password: string;
    fullName: string;
    companyName?: string;
  }) => Promise<{ error: string | null; needsEmailConfirmation: boolean }>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<{ error: string | null }>;
  updatePassword: (newPassword: string) => Promise<{ error: string | null }>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const configured = isSupabaseBrowserConfigured();
  const [loading, setLoading] = useState(configured);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [role, setRole] = useState<PortalRole | null>(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const refreshProfile = useCallback(async () => {
    if (!configured) return;
    const res = await apiFetch<{ profile: UserProfile; role: PortalRole }>('/api/client/profile');
    if (res.ok && res.data) {
      setProfile(res.data.profile);
      setRole(res.data.role);
    }
  }, [configured]);

  const refreshNotificationsCount = useCallback(async () => {
    if (!configured) return;
    const res = await apiFetch<{ unreadCount: number }>('/api/notifications?limit=1');
    if (res.ok && res.data) {
      setUnreadNotifications(res.data.unreadCount);
    }
  }, [configured]);

  useEffect(() => {
    const client = getSupabaseClient();
    if (!client) {
      return;
    }

    let mounted = true;

    void client.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      setSession(data.session ?? null);
      if (data.session) {
        await Promise.all([refreshProfile(), refreshNotificationsCount()]);
      }
      if (mounted) setLoading(false);
    });

    const { data: listener } = client.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession) {
        void refreshProfile();
        void refreshNotificationsCount();
      } else {
        setProfile(null);
        setRole(null);
        setUnreadNotifications(0);
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [refreshNotificationsCount, refreshProfile]);

  const signIn = useCallback(async (email: string, password: string) => {
    const client = getSupabaseClient();
    if (!client) {
      return { error: 'Supabase authentication is not configured yet in this environment.' };
    }
    const { error } = await client.auth.signInWithPassword({ email: email.trim(), password });
    return { error: error ? error.message : null };
  }, []);

  const signUp = useCallback(
    async (params: { email: string; password: string; fullName: string; companyName?: string }) => {
      const client = getSupabaseClient();
      if (!client) {
        return {
          error: 'Supabase authentication is not configured yet in this environment.',
          needsEmailConfirmation: false,
        };
      }
      const redirectOrigin =
        typeof window !== 'undefined' && window.location.origin
          ? window.location.origin
          : SITE_CONFIG.siteUrl;

      const { data, error } = await client.auth.signUp({
        email: params.email.trim(),
        password: params.password,
        options: {
          emailRedirectTo: `${redirectOrigin}/client/dashboard`,
          data: {
            full_name: params.fullName.trim(),
            company_name: params.companyName?.trim() || '',
          },
        },
      });
      if (error) {
        return { error: error.message, needsEmailConfirmation: false };
      }
      return { error: null, needsEmailConfirmation: !data.session };
    },
    [],
  );

  const signOut = useCallback(async () => {
    const client = getSupabaseClient();
    if (client) {
      await client.auth.signOut();
    }
    setSession(null);
    setProfile(null);
    setRole(null);
    setUnreadNotifications(0);
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    const client = getSupabaseClient();
    if (!client) {
      return { error: 'Supabase authentication is not configured yet in this environment.' };
    }
    const redirectOrigin =
      typeof window !== 'undefined' && window.location.origin
        ? window.location.origin
        : SITE_CONFIG.siteUrl;
    const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${redirectOrigin}/client/reset-password`,
    });
    return { error: error ? error.message : null };
  }, []);

  const updatePassword = useCallback(async (newPassword: string) => {
    const client = getSupabaseClient();
    if (!client) {
      return { error: 'Supabase authentication is not configured yet.' };
    }
    const { error } = await client.auth.updateUser({ password: newPassword });
    return { error: error ? error.message : null };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      configured,
      loading,
      user: session?.user ?? null,
      session,
      profile,
      role,
      unreadNotifications,
      refreshProfile,
      refreshNotificationsCount,
      signIn,
      signUp,
      signOut,
      requestPasswordReset,
      updatePassword,
    }),
    [
      configured,
      loading,
      session,
      profile,
      role,
      unreadNotifications,
      refreshProfile,
      refreshNotificationsCount,
      signIn,
      signUp,
      signOut,
      requestPasswordReset,
      updatePassword,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
