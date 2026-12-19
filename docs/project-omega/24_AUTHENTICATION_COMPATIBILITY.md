# Authentication compatibility

**6 December 2026 update.** Synthetic client/admin roles passed workspace checks. Actual account confirmation, recovery, token expiry and post-logout behavior remain open. [Current release evidence and owner actions](COMMERCIAL_LAUNCH_HANDOVER.md)

| Supabase setting or flow | Current support | Owner decision |
| --- | --- | --- |
| Minimum password length of eight | Registration, recovery and profile changes already validate eight. The update function also enforces the minimum. | Compatible with current application validation. Enforce on the server in an approved configuration change. |
| Current password verification | Signed-in profile submits `current_password` using the installed SDK. The recovery form submits a new password without a current password. | Stage both flows with synthetic users before switching it on. A mocked request proves payload wiring. |
| Secure password change using reauthentication | There is no OTP/nonce flow. A provider request that requires reauthentication explains that the user should sign in again. | Leave unenforced until fresh-session behavior and the OTP flow are tested with a controlled inbox. |
| Secure email changes | Profile email is read-only. No application email-change or two-address confirmation UI. | Keep secure confirmations enabled if already configured. No end-user email edit is provided. |
| Signup confirmation and password recovery | Supabase SDK calls and redirect routes exist. The owner reported redirect allowlist and custom SMTP configuration. Real inbox receipt and round trips remain pending. | Verify invitation, signup and recovery in isolation before changing confirmation or email templates. |
| TOTP | Admin settings expose enrollment, challenge and verification. Sign-in step-up, factor reset/recovery and an enforced AAL2 policy are incomplete. | Do not require administrator MFA. |
| Session restoration | Browser SDK persists and renews sessions. The server verifies the end-user token and resolves a trusted role. | Exercise expiry, expired links, account switching and recovery in the owner-authorized Preview. |
| CAPTCHA | The app supplies no widget or CAPTCHA token on signup, login or recovery. | Leave off for this app until widget, token submission and approved CSP are in place. |
| API keys | Public build accepts a publishable key or anon-role legacy key. A local mock confirms the server SDK uses a synthetic secret as the API key while sending a distinct end-user JWT to Auth. | Actual key exchange requires an authorized Preview. Keep the secret in the private server environment even though the variable name is `SUPABASE_SERVICE_ROLE_KEY`. |

[Supabase password security](https://supabase.com/docs/guides/auth/password-security) · [Password recovery and current password](https://supabase.com/docs/guides/auth/passwords) · [API key profiles](https://supabase.com/docs/guides/getting-started/api-keys) · [TOTP flow](https://supabase.com/docs/guides/auth/auth-mfa/totp) · [CAPTCHA integration](https://supabase.com/docs/guides/auth/auth-captcha) · [Auth mail paths](https://supabase.com/docs/guides/auth/auth-email-templates)
