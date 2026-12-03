import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { LinkButton } from '@/components/ui/Button';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { useAuth } from '@/contexts/useAuth';

export function AuthGuard({
  children,
  requireAdmin = false,
}: {
  children: ReactNode;
  requireAdmin?: boolean;
}) {
  const { configured, loading, user, role } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090B10] px-4">
        <div className="flex items-center gap-3 text-sm text-[#94A3B8]">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#1E293B] border-t-[#34D399]" />
          Verifying secure session...
        </div>
      </div>
    );
  }

  if (!configured) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090B10] px-4 py-12">
        <SurfaceCard className="max-w-lg text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-amber-500/35 bg-amber-500/10 text-amber-300">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-display text-xl font-bold text-[#F8FAFC]">
            Portal Authentication Not Configured Yet
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
            {requireAdmin ? 'The ALGOTECH Admin Workspace' : 'The ALGOTECH Client Portal'} requires{' '}
            <code className="text-[#34D399]">VITE_SUPABASE_URL</code> and{' '}
            <code className="text-[#34D399]">VITE_SUPABASE_ANON_KEY</code> alongside server-side Supabase credentials.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <LinkButton to="/" variant="primary" size="md">
              Return to Website
            </LinkButton>
            <LinkButton to="/contact" variant="secondary" size="md">
              Contact ALGOTECH
            </LinkButton>
          </div>
        </SurfaceCard>
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to={requireAdmin ? '/admin/login' : '/client/login'}
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  if (!role || (requireAdmin && role !== 'admin')) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090B10] px-4 py-12">
        <SurfaceCard className="max-w-lg text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-rose-500/35 bg-rose-500/10 text-rose-300">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-display text-xl font-bold text-[#F8FAFC]">
            {role ? '403 — Administrator Access Required' : 'Workspace access could not be verified'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
            {role ? 'Administrative workspaces are restricted to authorized ALGOTECH staff.' : 'Sign in again to verify your account. Contact ALGOTECH if the problem continues.'}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <LinkButton to={role ? '/client/dashboard' : requireAdmin ? '/admin/login' : '/client/login'} variant="primary" size="md">
              {role ? 'Go to Client Dashboard' : 'Sign in again'}
            </LinkButton>
            <LinkButton to="/" variant="secondary" size="md">
              Public Website
            </LinkButton>
          </div>
        </SurfaceCard>
      </div>
    );
  }

  return <>{children}</>;
}

export function WorkspaceLanding() {
  const { role } = useAuth();

  return (
    <Navigate
      to={role === 'admin' ? '/admin/dashboard' : '/client/dashboard'}
      replace
    />
  );
}
