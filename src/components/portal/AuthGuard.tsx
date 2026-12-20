import { useState, type ReactNode } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, ShieldAlert } from 'lucide-react';
import { Button, LinkButton } from '@/components/ui/Button';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { useAuth } from '@/contexts/useAuth';
import { consumeAuthIntent } from '@/lib/authHelpers';

function AccessDeniedView({
  title,
  message,
  primaryTo,
  primaryLabel,
}: {
  title: string;
  message: string;
  primaryTo: string;
  primaryLabel: string;
}) {
  const { signOut } = useAuth();
  const navigate = useNavigate();

  const handleSwitchAccount = async () => {
    await signOut();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-obsidian px-4 py-12">
      <SurfaceCard className="max-w-lg text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-rose-500/35 bg-rose-500/10 text-rose-500 dark:text-rose-300">
          <ShieldAlert className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="mt-4 font-display text-xl font-bold text-ink">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-muted">{message}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <LinkButton to={primaryTo} variant="primary" size="md">
            {primaryLabel}
          </LinkButton>
          <Button type="button" variant="secondary" size="md" onClick={() => void handleSwitchAccount()}>
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign Out &amp; Switch Account
          </Button>
          <LinkButton to="/" variant="outline" size="md">
            Public Website
          </LinkButton>
        </div>
      </SurfaceCard>
    </div>
  );
}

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
      <div className="flex min-h-screen items-center justify-center bg-obsidian px-4">
        <div className="flex items-center gap-3 text-sm text-slate-muted">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-line border-t-emerald-bright" />
          Verifying secure session...
        </div>
      </div>
    );
  }

  if (!configured) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-obsidian px-4 py-12">
        <SurfaceCard className="max-w-lg text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-amber-500/35 bg-amber-500/10 text-amber-500 dark:text-amber-300">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-display text-xl font-bold text-ink">
            Portal Authentication Not Configured Yet
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-muted">
            {requireAdmin ? 'The ALGOTECH Admin Workspace' : 'The ALGOTECH Client Portal'} requires{' '}
            <code className="text-emerald-bright">VITE_SUPABASE_URL</code> and{' '}
            <code className="text-emerald-bright">VITE_SUPABASE_ANON_KEY</code> alongside server-side Supabase credentials.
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
      <AccessDeniedView
        title={role ? '403 — Administrator Access Required' : 'Workspace access could not be verified'}
        message={
          role
            ? 'Administrative workspaces are restricted to server-verified ALGOTECH administrator accounts. Google Sign-In never auto-grants administrator privileges.'
            : 'Sign in again to verify your account. Contact ALGOTECH if the problem continues.'
        }
        primaryTo={role ? '/client/dashboard' : requireAdmin ? '/admin/login' : '/client/login'}
        primaryLabel={role ? 'Go to Client Dashboard' : 'Sign in again'}
      />
    );
  }

  return <>{children}</>;
}

export function WorkspaceLanding() {
  const { role } = useAuth();
  const [intent] = useState<'client' | 'admin'>(() => consumeAuthIntent());

  if (role === 'admin') {
    return <Navigate to="/admin/dashboard" replace />;
  }

  if (intent === 'admin') {
    return (
      <AccessDeniedView
        title="403 — Administrator Access Required"
        message="This account signed in successfully but does not hold a server-verified administrator role. Google Sign-In never grants admin access automatically."
        primaryTo="/client/dashboard"
        primaryLabel="Go to Client Dashboard"
      />
    );
  }

  return <Navigate to="/client/dashboard" replace />;
}
