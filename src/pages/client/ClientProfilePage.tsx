import { useState, type FormEvent } from 'react';
import { CheckCircle2, Lock } from 'lucide-react';
import { SeoHead } from '@/components/SeoHead';
import { FormField } from '@/components/forms/FormField';
import { getInputBorderClass, inputBaseClasses } from '@/components/forms/formStyles';
import { PortalShell } from '@/components/portal/PortalShell';
import { Button } from '@/components/ui/Button';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { useAuth, type UserProfile } from '@/contexts/useAuth';
import { apiFetch } from '@/lib/platformApi';
import { cn } from '@/lib/utils';

function ProfileEditorForm({
  profile,
  role,
  onSaved,
}: {
  profile: UserProfile | null;
  role: string | null;
  onSaved: () => Promise<void>;
}) {
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [companyName, setCompanyName] = useState(profile?.company_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [country, setCountry] = useState(profile?.country || '');
  const [timezone, setTimezone] = useState(profile?.timezone || 'Asia/Kolkata');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedNotice(null);

    const res = await apiFetch('/api/client/profile', {
      method: 'PATCH',
      body: { fullName, companyName, phone, country, timezone },
    });

    setSaving(false);
    if (!res.ok) {
      setError(res.message || 'Unable to save profile.');
      return;
    }
    await onSaved();
    setSavedNotice('Profile updated cleanly.');
  };

  return (
    <SurfaceCard>
      <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">Business Profile</h2>
      <p className="mt-1 text-xs text-[#94A3B8]">
        Role: <span className="font-mono text-[#34D399] uppercase">{role || 'client'}</span> (server-controlled)
      </p>

      <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
        <FormField id="prof-email" label="Account Email">
          <input
            id="prof-email"
            type="email"
            disabled
            value={profile?.email || ''}
            className={cn(inputBaseClasses, 'border-[#1E293B] opacity-70 cursor-not-allowed')}
          />
        </FormField>

        <FormField id="prof-name" label="Full Name" required>
          <input
            id="prof-name"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className={cn(inputBaseClasses, getInputBorderClass(false))}
          />
        </FormField>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField id="prof-company" label="Company" optional>
            <input
              id="prof-company"
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className={cn(inputBaseClasses, getInputBorderClass(false))}
            />
          </FormField>
          <FormField id="prof-phone" label="Phone" optional>
            <input
              id="prof-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={cn(inputBaseClasses, getInputBorderClass(false))}
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField id="prof-country" label="Country" optional>
            <input
              id="prof-country"
              type="text"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className={cn(inputBaseClasses, getInputBorderClass(false))}
            />
          </FormField>
          <FormField id="prof-tz" label="Timezone" optional>
            <input
              id="prof-tz"
              type="text"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className={cn(inputBaseClasses, getInputBorderClass(false))}
            />
          </FormField>
        </div>

        {error && <p className="text-xs text-rose-300">{error}</p>}
        {savedNotice && (
          <p className="flex items-center gap-1.5 text-xs text-[#34D399]">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            {savedNotice}
          </p>
        )}

        <Button type="submit" size="md" variant="primary" disabled={saving}>
          {saving ? 'Saving...' : 'Save Profile'}
        </Button>
      </form>
    </SurfaceCard>
  );
}

export default function ClientProfilePage() {
  const { profile, role, refreshProfile, updatePassword } = useAuth();
  const [newPassword, setNewPassword] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [pwStatus, setPwStatus] = useState<string | null>(null);

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    if (changingPassword) return;
    setPwStatus(null);
    if (newPassword.length < 8) {
      setPwStatus('Password must be at least 8 characters.');
      return;
    }
    setChangingPassword(true);
    const res = await updatePassword(newPassword, currentPassword);
    setChangingPassword(false);
    if (res.error) {
      setPwStatus(res.error);
    } else {
      setNewPassword('');
      setCurrentPassword('');
      setPwStatus('Password updated.');
    }
  };

  return (
    <>
      <SeoHead title="Profile & Security" description="Manage your ALGOTECH client profile." path="/client/profile" noIndex />
      <PortalShell mode="client" title="Profile & Security" subtitle="Account details and session security controls">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <ProfileEditorForm
            key={`${profile?.id || 'anon'}:${profile?.full_name || ''}:${profile?.company_name || ''}`}
            profile={profile}
            role={role}
            onSaved={refreshProfile}
          />

          <SurfaceCard>
            <div className="flex items-center gap-2 text-[#34D399]">
              <Lock className="h-4 w-4" aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">Password &amp; Account Security</h2>
            </div>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Authentication sessions are managed by Supabase Auth with strict Row Level Security isolation.
            </p>

            <form onSubmit={handlePasswordChange} className="mt-5 space-y-4">
              <FormField id="prof-current-pw" label="Current password" required>
                <input id="prof-current-pw" type="password" autoComplete="current-password" required
                  value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)}
                  className={cn(inputBaseClasses, getInputBorderClass())} />
              </FormField>
              <FormField id="prof-new-pw" label="New Password (min 8 chars)" required>
                <input
                  id="prof-new-pw"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className={cn(inputBaseClasses, getInputBorderClass(false))}
                />
              </FormField>
              {pwStatus && <p role="status" className="text-sm text-ink">{pwStatus}</p>}
              <Button type="submit" size="md" variant="secondary" disabled={changingPassword}>
                {changingPassword ? 'Updating…' : 'Update Password'}
              </Button>
            </form>
          </SurfaceCard>
        </div>
      </PortalShell>
    </>
  );
}
