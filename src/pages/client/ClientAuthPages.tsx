import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { SeoHead } from '@/components/SeoHead';
import { FormField } from '@/components/forms/FormField';
import { getInputBorderClass, inputBaseClasses } from '@/components/forms/formStyles';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Button, LinkButton } from '@/components/ui/Button';
import { useAuth } from '@/contexts/useAuth';
import { useTheme } from '@/contexts/useTheme';
import {
  hasPendingRecoveryUrlParams,
  parseOAuthCallbackError,
  resolveSafeAuthRedirect,
  validatePasswordPolicy,
} from '@/lib/authHelpers';
import { loadSupabaseClient } from '@/lib/supabaseClient';
import { cn } from '@/lib/utils';

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.28a12 12 0 0 0 0 10.8l4-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.6l4 3.1c.95-2.84 3.6-4.95 6.72-4.95z"
      />
    </svg>
  );
}

function PasswordInput({
  id,
  value,
  onChange,
  placeholder,
  autoComplete,
  minLength,
  required = true,
  hasError = false,
}: {
  id: string;
  value: string;
  onChange: (next: string) => void;
  placeholder: string;
  autoComplete: string;
  minLength?: number;
  required?: boolean;
  hasError?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        type={visible ? 'text' : 'password'}
        required={required}
        minLength={minLength}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn(inputBaseClasses, getInputBorderClass(hasError), 'pr-12')}
      />
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        className="absolute top-1/2 right-1 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-slate-muted transition-colors hover:bg-navy hover:text-ink"
      >
        {visible ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
      </button>
    </div>
  );
}

function GoogleAuthSection({
  onError,
  intent = 'client',
  adminNote = false,
}: {
  onError: (msg: string) => void;
  intent?: 'client' | 'admin';
  adminNote?: boolean;
}) {
  const { configured, googleOAuthEnabled, googleOAuthChecking, signInWithGoogle } = useAuth();
  const [busy, setBusy] = useState(false);

  const handleGoogleClick = async () => {
    setBusy(true);
    const res = await signInWithGoogle(intent);
    setBusy(false);
    if (res.error) onError(res.error);
  };

  return (
    <div className="mt-5">
      <div className="relative flex items-center py-2">
        <span className="h-px flex-1 bg-line" aria-hidden="true" />
        <span className="px-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-slate-muted">
          Or continue with
        </span>
        <span className="h-px flex-1 bg-line" aria-hidden="true" />
      </div>

      {configured && googleOAuthEnabled ? (
        <Button
          type="button"
          variant="secondary"
          size="md"
          disabled={busy}
          onClick={() => void handleGoogleClick()}
          className="mt-2 w-full justify-center gap-2.5"
        >
          <GoogleMark />
          <span>{busy ? 'Redirecting to Google...' : 'Sign in with Google'}</span>
        </Button>
      ) : (
        <div className="mt-2 space-y-2">
          <button
            type="button"
            disabled
            aria-disabled="true"
            className="flex min-h-[44px] w-full cursor-not-allowed items-center justify-center gap-2.5 rounded-lg border border-line bg-canvas px-4 py-2 text-sm font-medium text-slate-muted opacity-75"
          >
            <GoogleMark />
            <span>
              {googleOAuthChecking
                ? 'Checking Google sign-in availability...'
                : 'Sign in with Google — Setup pending'}
            </span>
          </button>
          <p className="text-[11px] leading-relaxed text-slate-muted">
            {configured
              ? 'Google OAuth activates automatically once enabled in Supabase Auth with approved client credentials. Use email & password to sign in now.'
              : 'Google OAuth requires Supabase Auth configuration in this environment.'}
          </p>
        </div>
      )}

      {adminNote && (
        <div className="mt-3 rounded-xl border border-line bg-canvas px-4 py-3 text-xs leading-relaxed text-slate-muted">
          <span className="font-semibold text-ink">Strict role isolation:</span> Only server-verified administrator accounts are granted Admin Workspace access. Google Sign-In never auto-grants administrator privileges.
        </div>
      )}
    </div>
  );
}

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
  const { theme, toggleTheme } = useTheme();

  return (
    <main className="min-h-dvh bg-obsidian px-4 py-6 sm:px-8 sm:py-10">
      <div className="mx-auto grid w-full max-w-5xl overflow-hidden rounded-3xl border border-line shadow-2xl md:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)]">
        {/* Left: Branded Architectural Security Panel */}
        <div className="auth-lattice relative flex min-w-0 flex-col justify-between gap-8 border-b border-line p-6 text-[#F8FAFC] sm:p-10 md:border-r md:border-b-0 md:p-12">
          <div className="flex items-center justify-between gap-3">
            <Link to="/" className="inline-flex min-h-11 items-center rounded-lg">
              <BrandLogo />
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-[#243244] bg-[#0d1522]/80 text-[#94A3B8] transition-colors hover:border-[#34D399]/60 hover:text-[#34D399]"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>

          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#10B981]/40 bg-[#10B981]/12 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#34D399]">
              <Lock className="h-3 w-3" aria-hidden="true" />
              {badge}
            </span>
            <h1 className="mt-5 max-w-[15ch] text-balance font-display text-3xl font-semibold leading-[1.05] tracking-[-0.035em] text-[#F8FAFC] sm:text-4xl lg:text-5xl">
              {title}
            </h1>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#94A3B8] sm:text-base">
              {subtitle}
            </p>
          </div>

          <ul className="space-y-2.5 border-t border-[#1E2B3C] pt-5 text-xs text-[#94A3B8]">
            <li className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#34D399]" aria-hidden="true" />
              <span>Role-isolated PostgreSQL RLS &amp; verified sessions</span>
            </li>
            <li className="flex items-center gap-2.5">
              <KeyRound className="h-4 w-4 shrink-0 text-[#34D399]" aria-hidden="true" />
              <span>Email confirmation &amp; secure password recovery</span>
            </li>
          </ul>
        </div>

        {/* Right: Elevated Auth Form Surface */}
        <div className="flex min-w-0 flex-col justify-between bg-panel p-6 sm:p-10">
          <div>
            {!configured && (
              <div className="mb-5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs leading-relaxed text-amber-300">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                  <span>Sign-in is unavailable in this environment until Supabase Auth variables are configured.</span>
                </div>
              </div>
            )}
            {children}
          </div>

          <div className="mt-8 border-t border-line pt-4 text-center text-xs text-slate-muted">
            <Link to="/" className="inline-flex min-h-[44px] items-center gap-1.5 px-3 font-medium transition-colors hover:text-emerald-bright">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Return to ALGOTECH website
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
  const callbackError = useMemo(
    () => parseOAuthCallbackError(location.search, location.hash),
    [location.search, location.hash],
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const displayedError = error ?? callbackError;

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
    const destination = resolveSafeAuthRedirect(requestedPath, '/workspace');
    navigate(destination, { replace: true });
  };

  return (
    <>
      <SeoHead title="Client Portal Sign In" description="Sign in to your ALGOTECH client workspace." path="/client/login" noIndex />
      <AuthCardShell
        badge="Client Portal"
        title="Sign in to your workspace"
        subtitle="Track proposals, milestones, deliverables, messages, documents, and invoices securely."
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

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="login-password" className="text-sm font-medium text-ink">
                Password <span className="text-emerald-bright">*</span>
              </label>
              <Link
                to="/client/forgot-password"
                className="text-xs font-semibold text-emerald-bright transition-colors hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <PasswordInput
              id="login-password"
              value={password}
              onChange={setPassword}
              placeholder="Your password"
              autoComplete="current-password"
            />
          </div>

          {displayedError && (
            <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
              {displayedError}
            </div>
          )}

          <Button type="submit" size="md" variant="primary" className="w-full" disabled={submitting || !configured}>
            {submitting ? 'Signing in...' : 'Sign In'}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </form>

        <GoogleAuthSection onError={setError} />

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-xs">
          <Link to="/client/register" className="inline-flex min-h-[44px] items-center font-semibold text-emerald-bright hover:underline">
            Create client account
          </Link>
          <Link
            to="/admin/login"
            className="inline-flex min-h-[44px] items-center gap-1.5 font-medium text-slate-muted hover:text-emerald-bright"
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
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

  const policy = validatePasswordPolicy(password);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setConfirmationMessage(null);
    if (!policy.valid) {
      setError(policy.error);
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
        subtitle="Standard client permissions only. Your workspace stays strictly isolated from every other account."
      >
        {confirmationMessage ? (
          <div className="space-y-5">
            <div className="rounded-xl border border-emerald/45 bg-emerald/10 p-4 text-sm text-ink">
              <div className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-5 w-5 shrink-0 text-emerald-bright" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Email Verification Required</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-muted">{confirmationMessage}</p>
                </div>
              </div>
            </div>
            <LinkButton to="/client/login" variant="primary" size="md" className="w-full">
              Proceed to Sign In
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </LinkButton>
          </div>
        ) : (
          <>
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

              <FormField id="reg-password" label="Password" required>
                <PasswordInput
                  id="reg-password"
                  value={password}
                  onChange={setPassword}
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                />
              </FormField>

              <p className={cn('flex items-center gap-2 text-xs', policy.minLengthOk ? 'text-emerald-bright' : 'text-slate-muted')}>
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Minimum 8 characters required</span>
              </p>

              {error && (
                <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
                  {error}
                </div>
              )}

              <Button type="submit" size="md" variant="primary" className="w-full" disabled={submitting || !configured}>
                {submitting ? 'Creating account...' : 'Create Client Account'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
              <p className="text-xs leading-relaxed text-slate-muted">
                Review our{' '}
                <Link to="/privacy-policy" className="text-emerald-bright underline">
                  Privacy Policy
                </Link>{' '}
                and{' '}
                <Link to="/terms" className="text-emerald-bright underline">
                  Terms &amp; Conditions
                </Link>{' '}
                before registering.
              </p>
            </form>

            <GoogleAuthSection onError={setError} />
          </>
        )}

        <div className="mt-5 border-t border-line pt-4 text-center text-xs">
          <Link to="/client/login" className="inline-flex min-h-[44px] items-center font-medium text-slate-muted hover:text-emerald-bright">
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
        subtitle="Enter your account email and we will send a secure one-time recovery link if an account exists."
      >
        {sent ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-emerald/45 bg-emerald/10 p-4 text-sm leading-relaxed text-ink">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-bright" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Check your inbox</p>
                  <p className="mt-1 text-xs text-slate-muted">
                    If an account matches that address and email delivery is active, a secure password recovery link has been dispatched. Check spam/junk folders if it does not arrive within a minute.
                  </p>
                </div>
              </div>
            </div>
            <LinkButton to="/client/login" variant="secondary" size="md" className="w-full">
              Return to Sign In
            </LinkButton>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField id="recover-email" label="Account Email" required>
              <input
                id="recover-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className={cn(inputBaseClasses, getInputBorderClass(false))}
              />
            </FormField>
            {error && (
              <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
                {error}
              </div>
            )}
            <Button type="submit" size="md" variant="primary" className="w-full" disabled={submitting || !configured}>
              {submitting ? 'Sending recovery link...' : 'Send Recovery Link'}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </form>
        )}
        <div className="mt-5 border-t border-line pt-4 text-center text-xs">
          <Link to="/client/login" className="inline-flex min-h-[44px] items-center font-medium text-slate-muted hover:text-emerald-bright">
            Back to Sign In
          </Link>
        </div>
      </AuthCardShell>
    </>
  );
}

export function ResetPasswordPage() {
  const { updatePassword, configured, loading, session, recoverySessionActive } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(() => {
    const params = new URLSearchParams(location.search);
    return configured && Boolean(params.get('token_hash') && params.get('type') === 'recovery');
  });
  const [otpError, setOtpError] = useState<string | null>(null);

  const callbackError = useMemo(
    () => parseOAuthCallbackError(location.search, location.hash),
    [location.search, location.hash],
  );
  const hasPendingParams = useMemo(
    () => hasPendingRecoveryUrlParams(location.search, location.hash),
    [location.search, location.hash],
  );

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const tokenHash = params.get('token_hash');
    const type = params.get('type');
    if (!tokenHash || type !== 'recovery') return;
    let active = true;
    void loadSupabaseClient().then(async (client) => {
      if (!active || !client) return;
      const { error: verifyErr } = await client.auth.verifyOtp({ token_hash: tokenHash, type: 'recovery' });
      if (!active) return;
      if (verifyErr) {
        setOtpError('That verification or recovery link has expired or was already used. Request a new link to continue.');
      }
      setOtpVerifying(false);
    });
    return () => {
      active = false;
    };
  }, [location.search]);

  const policy = validatePasswordPolicy(password, confirmPassword);
  const verifyingLink = otpVerifying || (configured && loading) || (configured && hasPendingParams && !session && !recoverySessionActive && !otpError && !callbackError);
  const resolvedError = otpError ?? callbackError;
  const linkInvalidOrMissing = !verifyingLink && !done && (Boolean(resolvedError) || (configured && !session && !recoverySessionActive));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!policy.valid) {
      setError(policy.error);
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
    setTimeout(() => navigate('/workspace', { replace: true }), 1400);
  };

  return (
    <>
      <SeoHead title="Set New Password" description="Set a new password for your ALGOTECH account." path="/client/reset-password" noIndex />
      <AuthCardShell
        badge="Security Update"
        title="Choose a new password"
        subtitle="Set a strong password of at least 8 characters to regain access to your account."
      >
        {done ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-emerald/45 bg-emerald/10 p-4 text-sm text-ink">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-bright" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Password updated successfully</p>
                  <p className="mt-1 text-xs text-slate-muted">Redirecting securely to your workspace...</p>
                </div>
              </div>
            </div>
            <LinkButton to="/client/login" variant="secondary" size="md" className="w-full">
              Go to Sign In
            </LinkButton>
          </div>
        ) : verifyingLink ? (
          <div className="flex items-center justify-center gap-3 rounded-xl border border-line bg-canvas p-6 text-sm text-slate-muted">
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-line border-t-emerald-bright" aria-hidden="true" />
            <span>Verifying secure recovery link...</span>
          </div>
        ) : linkInvalidOrMissing ? (
          <div className="space-y-4">
            <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs leading-relaxed text-rose-500 dark:text-rose-300">
              <p className="font-semibold">Recovery link invalid or expired</p>
              <p className="mt-1">
                {resolvedError || 'Open the latest recovery link directly from your email inbox, or request a fresh recovery link below.'}
              </p>
            </div>
            <LinkButton to="/client/forgot-password" variant="primary" size="md" className="w-full">
              Request a New Recovery Link
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </LinkButton>
            <div className="text-center text-xs">
              <Link to="/client/login" className="inline-flex min-h-[44px] items-center text-slate-muted hover:text-emerald-bright">
                Back to Sign In
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField id="new-password" label="New Password" required>
              <PasswordInput
                id="new-password"
                value={password}
                onChange={setPassword}
                minLength={8}
                autoComplete="new-password"
                placeholder="At least 8 characters"
              />
            </FormField>

            <FormField id="confirm-password" label="Confirm New Password" required>
              <PasswordInput
                id="confirm-password"
                value={confirmPassword}
                onChange={setConfirmPassword}
                minLength={8}
                autoComplete="new-password"
                placeholder="Re-enter your new password"
                hasError={Boolean(confirmPassword) && !policy.matchesConfirm}
              />
            </FormField>

            <ul className="space-y-1.5 text-xs">
              <li className={cn('flex items-center gap-2', policy.minLengthOk ? 'text-emerald-bright' : 'text-slate-muted')}>
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>At least 8 characters</span>
              </li>
              <li className={cn('flex items-center gap-2', confirmPassword && policy.matchesConfirm ? 'text-emerald-bright' : 'text-slate-muted')}>
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Both password fields match</span>
              </li>
            </ul>

            {error && (
              <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
                {error}
              </div>
            )}

            <Button type="submit" size="md" variant="primary" className="w-full" disabled={submitting || !configured}>
              {submitting ? 'Updating password...' : 'Update Password'}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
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
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const callbackError = useMemo(
    () => parseOAuthCallbackError(location.search, location.hash),
    [location.search, location.hash],
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const displayedError = error ?? callbackError;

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
        subtitle="Access requires a server-verified administrator role assigned through owner provisioning."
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

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="admin-password" className="text-sm font-medium text-ink">
                Password <span className="text-emerald-bright">*</span>
              </label>
              <Link
                to="/client/forgot-password"
                className="text-xs font-semibold text-emerald-bright transition-colors hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <PasswordInput
              id="admin-password"
              value={password}
              onChange={setPassword}
              placeholder="Administrator password"
              autoComplete="current-password"
            />
          </div>

          {displayedError && (
            <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-500 dark:text-rose-300">
              {displayedError}
            </div>
          )}

          <Button type="submit" size="md" variant="primary" className="w-full" disabled={submitting || !configured}>
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            {submitting ? 'Verifying role...' : 'Sign In to Admin'}
          </Button>
        </form>

        <GoogleAuthSection onError={setError} intent="admin" adminNote />

        <div className="mt-5 border-t border-line pt-4 text-center">
          <Link
            to="/client/login"
            className="inline-flex min-h-[44px] items-center text-xs font-medium text-slate-muted hover:text-emerald-bright"
          >
            Client Sign In
          </Link>
        </div>
      </AuthCardShell>
    </>
  );
}
