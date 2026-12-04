import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Session } from '@supabase/supabase-js';
import { SITE_CONFIG } from '@/data/site';
import { apiFetch } from '@/lib/platformApi';
import { getSupabaseClient, isSupabaseBrowserConfigured } from '@/lib/supabaseClient';

import { AuthContext, type AuthContextValue, type PortalRole, type UserProfile } from './useAuth';

export function AuthProvider({ children }: { children: ReactNode }) {
  const configured = isSupabaseBrowserConfigured();
  const [loading, setLoading] = useState(configured);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [role, setRole] = useState<PortalRole | null>(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const sessionRef = useRef<Session | null>(null);

  const refreshProfile = useCallback(async () => {
    const active = sessionRef.current;
    if (!configured || !active) return;
    const res = await apiFetch<{ profile: UserProfile; role: PortalRole }>('/api/client/profile');
    if (sessionRef.current?.user.id !== active.user.id || sessionRef.current.access_token !== active.access_token) return;
    if (res.ok && res.data?.profile?.id === active.user.id &&
        (res.data.role === 'admin' || res.data.role === 'client')) {
      setProfile(res.data.profile);
      setRole(res.data.role);
    } else {
      setProfile(null);
      setRole(null);
    }
  }, [configured]);

  const refreshNotificationsCount = useCallback(async () => {
    const active = sessionRef.current;
    if (!configured || !active) return;
    const res = await apiFetch<{ unreadCount: number }>('/api/notifications?limit=1');
    if (sessionRef.current?.user.id === active.user.id && sessionRef.current.access_token === active.access_token && res.ok && res.data) {
      setUnreadNotifications(res.data.unreadCount);
    }
  }, [configured]);

  useEffect(() => {
    const client = getSupabaseClient();
    if (!client) {
      return;
    }

    let timer: ReturnType<typeof setTimeout> | undefined;
    const { data: listener } = client.auth.onAuthStateChange((_event, nextSession) => {
      clearTimeout(timer);
      const changedAccount = sessionRef.current?.user.id !== nextSession?.user.id;
      sessionRef.current = nextSession;
      setSession(nextSession);
      if (changedAccount || !nextSession) {
        setProfile(null);
        setRole(null);
        setUnreadNotifications(0);
      }
      if (!nextSession) {
        setLoading(false);
        return;
      }
      if (changedAccount) setLoading(true);
      // Supabase invokes auth listeners under a lock. Fetch after the callback returns.
      timer = setTimeout(() => {
        void Promise.all([refreshProfile(), refreshNotificationsCount()]).finally(() => {
          if (sessionRef.current === nextSession) setLoading(false);
        });
      }, 0);
    });

    return () => {
      clearTimeout(timer);
      sessionRef.current = null;
      listener.subscription.unsubscribe();
    };
  }, [refreshNotificationsCount, refreshProfile]);

  const signIn = useCallback(async (email: string, password: string) => {
    const client = getSupabaseClient();
    if (!client) {
      return { error: 'Supabase authentication is not configured yet in this environment.' };
    }
    try {
      const { error } = await client.auth.signInWithPassword({ email: email.trim(), password });
      if (!error) return { error: null };
      if (error.status === 429) return { error: 'Too many sign-in attempts. Wait a moment and try again.' };
      if (!error.status || error.status >= 500) return { error: 'Sign-in is temporarily unavailable. Try again shortly.' };
      return { error: 'Unable to sign in. Check your email and password or reset your password.' };
    } catch {
      return { error: 'Sign-in is temporarily unavailable. Try again shortly.' };
    }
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
    sessionRef.current = null;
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

  const updatePassword = useCallback(async (newPassword: string, currentPassword?: string) => {
    const client = getSupabaseClient();
    if (!client) {
      return { error: 'Supabase authentication is not configured yet.' };
    }
    if (newPassword.length < 8) return { error: 'Use at least eight characters for the new password.' };
    try {
      const { error } = await client.auth.updateUser({
        password: newPassword,
        ...(currentPassword === undefined ? {} : { current_password: currentPassword }),
      });
      if (!error) return { error: null };
      if (error.code === 'reauthentication_needed') {
        return { error: 'Sign in again before changing your password.' };
      }
      return { error: 'The password change was rejected. Check your current password and the new password requirements, or request a recovery link.' };
    } catch {
      return { error: 'The password change could not be confirmed. Sign in again before trying another change.' };
    }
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
