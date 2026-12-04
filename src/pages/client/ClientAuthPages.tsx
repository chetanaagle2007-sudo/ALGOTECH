import { useState, type FormEvent, type ReactNode } from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, Lock, Mail, ShieldCheck } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { SeoHead } from '@/components/SeoHead';
import { FormField } from '@/components/forms/FormField';
import { getInputBorderClass, inputBaseClasses } from '@/components/forms/formStyles';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Button } from '@/components/ui/Button';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { useAuth } from '@/contexts/useAuth';
import { cn } from '@/lib/utils';

function AuthCardShell({
  title,
  subtitle,
  badge,
  children,
}: {
  title: string;
  subtitle: string;
  badge: string;
  children: ReactNode;
}) {
  const { configured } = useAuth();
  return (
    <main className="grid min-h-dvh place-items-center bg-obsidian px-4 py-6 sm:px-8 sm:py-10">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-lg border border-line md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <div className="architecture-grid min-w-0 border-b border-line p-5 sm:p-9 md:border-r md:border-b-0 md:p-12">
          <Link to="/" className="inline-flex min-h-11 items-center rounded-md">
            <BrandLogo />
          </Link>
          <span className="mt-5 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-emerald-bright md:mt-12">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            {badge}
          </span>
          <h1 className="mt-3 max-w-[16ch] text-balance font-display text-3xl leading-tight font-semibold text-ink sm:text-5xl">{title}</h1>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-muted sm:text-base">{subtitle}</p>
        </div>

        <div className="min-w-0 bg-panel p-4 sm:p-8">
        <SurfaceCard className="border-0 bg-transparent p-0 sm:p-0">
          {!configured && (
            <div className="mb-5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs leading-relaxed text-amber-200">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                <span>Sign-in is unavailable in this environment. Contact ALGOTECH if you need help accessing your workspace.</span>
              </div>
            </div>
          )}
          {children}
        </SurfaceCard>

        <div className="mt-6 text-center text-xs text-[#94A3B8]">
          <Link to="/" className="inline-flex min-h-[44px] items-center px-3 hover:text-[#34D399]">
            &larr; Return to ALGOTECH website
          </Link>
        </div>
        </div>
      </div>
    </main>
  );
}

export function ClientLoginPage() {
  const { signIn, configured } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const from = ((location.state as { from?: string } | null)?.from) || '/client/dashboard';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await signIn(email, password);
    setSubmitting(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    const requestedPath = (location.state as { from?: unknown } | null)?.from;

    const destination =
      typeof requestedPath === 'string' &&
      requestedPath === from &&
      /^\/client\/(?:dashboard|profile|messages|proposals|projects|invoices|notifications|trust)(?:[?#].*)?$/.test(requestedPath)
        ? requestedPath
        : '/workspace';

    navigate(destination, { replace: true });
  };

  return (
    <>
      <SeoHead title="Client Portal Sign In" description="Sign in to your ALGOTECH client workspace." path="/client/login" noIndex />
      <AuthCardShell
        badge="Client Portal"
        title="Sign in to your workspace"
        subtitle="Track proposals, milestones, deliverables, messages, and invoices in one place."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField id="login-email" label="Email Address" required>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className={cn(inputBaseClasses, getInputBorderClass(false))}
            />
          </FormField>

          <FormField id="login-password" label="Password" required>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Your password"
              className={cn(inputBaseClasses, getInputBorderClass(false))}
            />
          </FormField>

          {error && (
            <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
              {error}
            </div>
          )}

          <Button type="submit" size="md" variant="primary" className="w-full" disabled={submitting || !configured}>
            {submitting ? 'Signing in...' : 'Sign In'}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </form>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#1E293B] pt-4 text-xs">
          <Link to="/client/forgot-password" className="inline-flex min-h-[44px] items-center text-[#94A3B8] hover:text-[#34D399]">
            Forgot password?
          </Link>
          <Link to="/client/register" className="inline-flex min-h-[44px] items-center font-semibold text-[#34D399] hover:text-[#F8FAFC]">
            Create client account
          </Link>
        </div>

        <div className="mt-3 border-t border-[#1E293B] pt-3 text-center">
          <Link
            to="/admin/login"
            className="inline-flex min-h-[44px] items-center gap-2 text-xs font-medium text-[#94A3B8] hover:text-[#34D399] focus-visible:outline-2 focus-visible:outline-[#34D399]"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Administrator Sign In
          </Link>
        </div>
      </AuthCardShell>
    </>
  );
}

export function ClientRegisterPage() {
  const { signUp, configured } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirmationMessage, setConfirmationMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setConfirmationMessage(null);
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setSubmitting(true);
    const res = await signUp({ email, password, fullName, companyName });
    setSubmitting(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    if (res.needsEmailConfirmation) {
      setConfirmationMessage(
        'Registration initiated. Check your email inbox for the Supabase verification link before signing in.',
      );
      return;
    }
    navigate('/client/dashboard', { replace: true });
  };

  return (
    <>
      <SeoHead title="Create Client Account" description="Register for an ALGOTECH client workspace account." path="/client/register" noIndex />
      <AuthCardShell
        badge="Client Registration"
        title="Create your ALGOTECH account"
        subtitle="Standard client permissions only. Never shares your records with other accounts."
      >
        {confirmationMessage ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-200">
              <div className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-5 w-5 shrink-0 text-[#34D399]" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Verification Required</p>
                  <p className="mt-1 text-xs leading-relaxed">{confirmationMessage}</p>
                </div>
              </div>
            </div>
            <Link to="/client/login" className="block text-center text-sm font-semibold text-[#34D399] hover:text-[#F8FAFC]">
              Proceed to Sign In &rarr;
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField id="reg-name" label="Full Name" required>
              <input
                id="reg-name"
                type="text"
                required
                minLength={2}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                className={cn(inputBaseClasses, getInputBorderClass(false))}
              />
            </FormField>

            <FormField id="reg-company" label="Company / Organization" optional>
              <input
                id="reg-company"
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Organization name"
                className={cn(inputBaseClasses, getInputBorderClass(false))}
              />
            </FormField>

            <FormField id="reg-email" label="Work Email" required>
              <input
                id="reg-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className={cn(inputBaseClasses, getInputBorderClass(false))}
              />
            </FormField>

            <FormField id="reg-password" label="Password (min 8 chars)" required>
              <input
                id="reg-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className={cn(inputBaseClasses, getInputBorderClass(false))}
              />
            </FormField>

            {error && (
              <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
                {error}
              </div>
            )}

            <Button type="submit" size="md" variant="primary" className="w-full" disabled={submitting || !configured}>
              {submitting ? 'Creating account...' : 'Create Client Account'}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
            <p className="text-sm text-slate-muted">Review our <Link to="/privacy-policy" className="text-emerald-bright underline">Privacy Policy</Link> and <Link to="/terms" className="text-emerald-bright underline">Terms &amp; Conditions</Link> before registering.</p>
          </form>
        )}

        <div className="mt-5 border-t border-[#1E293B] pt-4 text-center text-xs">
          <Link to="/client/login" className="inline-flex min-h-[44px] items-center text-[#94A3B8] hover:text-[#34D399]">
            Already registered? Sign in
          </Link>
        </div>
      </AuthCardShell>
    </>
  );
}

export function ForgotPasswordPage() {
  const { requestPasswordReset, configured } = useAuth();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await requestPasswordReset(email);
    setSubmitting(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    setSent(true);
  };

  return (
    <>
      <SeoHead title="Recover Password" description="Reset your ALGOTECH portal password." path="/client/forgot-password" noIndex />
      <AuthCardShell
        badge="Password Recovery"
        title="Reset your password"
        subtitle="Enter your registered email to receive a password recovery link via Supabase Auth."
      >
        {sent ? (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-xs leading-relaxed text-emerald-200">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#34D399]" aria-hidden="true" />
              <span>If an account matches that address and email delivery is configured, a recovery link has been dispatched.</span>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField id="recover-email" label="Account Email" required>
              <input
                id="recover-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className={cn(inputBaseClasses, getInputBorderClass(false))}
              />
            </FormField>
            {error && (
              <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
                {error}
              </div>
            )}
            <Button type="submit" size="md" variant="primary" className="w-full" disabled={submitting || !configured}>
              {submitting ? 'Sending link...' : 'Send Recovery Link'}
            </Button>
          </form>
        )}
        <div className="mt-5 border-t border-[#1E293B] pt-4 text-center text-xs">
          <Link to="/client/login" className="inline-flex min-h-[44px] items-center text-[#94A3B8] hover:text-[#34D399]">
            Back to Sign In
          </Link>
        </div>
      </AuthCardShell>
    </>
  );
}

export function ResetPasswordPage() {
  const { updatePassword, configured } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    setSubmitting(true);
    const res = await updatePassword(password);
    setSubmitting(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    setDone(true);
    setTimeout(() => navigate('/client/dashboard', { replace: true }), 1200);
  };

  return (
    <>
      <SeoHead title="Set New Password" description="Set a new password for your ALGOTECH account." path="/client/reset-password" noIndex />
      <AuthCardShell badge="Security Update" title="Choose a new password" subtitle="Minimum 8 characters required.">
        {done ? (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-xs text-emerald-200">
            Password updated. Redirecting to your portal...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField id="new-password" label="New Password" required>
              <input
                id="new-password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className={cn(inputBaseClasses, getInputBorderClass(false))}
              />
            </FormField>
            {error && (
              <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
                {error}
              </div>
            )}
            <Button type="submit" size="md" variant="primary" className="w-full" disabled={submitting || !configured}>
              {submitting ? 'Updating...' : 'Update Password'}
            </Button>
          </form>
        )}
      </AuthCardShell>
    </>
  );
}

export function AdminLoginPage() {
  const { signIn, configured } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await signIn(email, password);
    setSubmitting(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    navigate('/admin/dashboard', { replace: true });
  };

  return (
    <>
      <SeoHead title="Administrator Sign In" description="Protected ALGOTECH administrator login." path="/admin/login" noIndex />
      <AuthCardShell
        badge="Protected Admin Workspace"
        title="Administrator Sign In"
        subtitle="Access requires a server-verified administrator role assigned via owner provisioning."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField id="admin-email" label="Administrator Email" required>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@algotech..."
              className={cn(inputBaseClasses, getInputBorderClass(false))}
            />
          </FormField>

          <FormField id="admin-password" label="Password" required>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Administrator password"
              className={cn(inputBaseClasses, getInputBorderClass(false))}
            />
          </FormField>

          {error && (
            <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
              {error}
            </div>
          )}

          <Button type="submit" size="md" variant="primary" className="w-full" disabled={submitting || !configured}>
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            {submitting ? 'Verifying role...' : 'Sign In to Admin'}
          </Button>
        </form>

        <div className="mt-5 border-t border-[#1E293B] pt-4 text-center">
          <Link
            to="/client/login"
            className="inline-flex min-h-[44px] items-center text-xs font-medium text-[#94A3B8] hover:text-[#34D399] focus-visible:outline-2 focus-visible:outline-[#34D399]"
          >
            Client Sign In
          </Link>
        </div>
      </AuthCardShell>
    </>
  );
}
