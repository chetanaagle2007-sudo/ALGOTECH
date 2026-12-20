import { createContext, useContext } from 'react';
import type { Session, User } from '@supabase/supabase-js';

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

export interface AuthContextValue {
  configured: boolean;
  loading: boolean;
  googleOAuthEnabled: boolean;
  googleOAuthChecking: boolean;
  recoverySessionActive: boolean;
  user: User | null;
  session: Session | null;
  profile: UserProfile | null;
  role: PortalRole | null;
  unreadNotifications: number;
  refreshProfile: () => Promise<void>;
  refreshNotificationsCount: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signInWithGoogle: (intent?: 'client' | 'admin') => Promise<{ error: string | null }>;
  signUp: (params: {
    email: string;
    password: string;
    fullName: string;
    companyName?: string;
  }) => Promise<{ error: string | null; needsEmailConfirmation: boolean }>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<{ error: string | null }>;
  updatePassword: (newPassword: string, currentPassword?: string) => Promise<{ error: string | null }>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
