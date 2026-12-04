# Release file manifest

Review candidates individually. From the repository root, the proposed owner-operated commands after explicit staging approval are:

```powershell
git diff --check
git diff --cached --check
git add -- README.md ALGOTECH_DEVELOPMENT_STATUS.md ALGOTECH_RELEASE_RUNBOOK.md ALGOTECH_RELEASE_HANDOVER.md package.json index.html public/_headers vite.config.ts
git add -- functions/api/admin/enquiries.ts src/App.tsx src/components/SeoHead.tsx src/components/seoMetadata.ts src/components/forms/SubmissionFeedback.tsx src/contexts/AuthContext.tsx src/data/publicRoutes.ts src/lib/submissions.ts src/pages/HomePage.tsx src/pages/ServicesPage.tsx src/pages/ServiceDetailPage.tsx src/pages/admin/AdminEnquiriesPage.tsx src/pages/client/ClientDashboardPage.tsx src/prerender.tsx
git add -- src/components/portal/EnquiryDeliveryPanel.tsx src/components/projects/ProjectModal.tsx src/data/projects.ts
git add -- src/index.css src/components/visuals/DeliveryBlueprint.tsx src/components/layout/Footer.tsx src/components/layout/Layout.tsx src/components/layout/Navbar.tsx src/components/layout/PublicIntro.tsx src/components/forms/formStyles.ts src/components/portal/MessagesWorkspace.tsx src/components/portal/PortalShell.tsx src/components/portal/StatusBadge.tsx src/components/ui/ScrollableTable.tsx src/components/ui/SurfaceCard.tsx
git add -- src/pages/AboutPage.tsx src/pages/ContactPage.tsx src/pages/NotFoundPage.tsx src/pages/PrivacyPolicyPage.tsx src/pages/ProjectsPage.tsx src/pages/QuotePage.tsx src/pages/TechnologyPage.tsx src/pages/TermsPage.tsx src/pages/admin/AdminDashboardPage.tsx src/pages/client/ClientAuthPages.tsx src/pages/client/ClientInvoicesPage.tsx src/pages/client/ClientProjectsPage.tsx
git add -- scripts/prerender.mjs scripts/publicBuildEnv.ts tests/browserResponsive.mjs tests/browserPortalFixture.mjs tests/enquirySubmission.test.ts tests/prerenderOutput.check.mjs tests/publicBuildEnv.test.ts
git add -- .dev.vars.example functions/_lib/clientInvitation.ts functions/_lib/outbound.ts functions/api/admin/payments.ts functions/api/admin/settings.ts functions/api/emailNotifications.ts functions/api/submit.ts
git add -- src/components/portal/WorkspaceTask.tsx src/contexts/useAuth.ts src/pages/admin/AdminClientsPage.tsx src/pages/admin/AdminInvoicesPage.tsx src/pages/admin/AdminPaymentsPage.tsx src/pages/admin/AdminProjectsPage.tsx src/pages/admin/AdminProposalsPage.tsx src/pages/admin/AdminSettingsPage.tsx src/pages/client/ClientNotificationsPage.tsx src/pages/client/ClientProfilePage.tsx tests/verificationIsolation.test.ts
git add -- docs/project-omega
git add -- .env.example src/data/site.ts src/components/layout/LegalPolicyPage.tsx src/pages/RefundPolicyPage.tsx src/pages/DeliveryPolicyPage.tsx src/pages/client/ClientProposalsPage.tsx
git diff --cached --stat
git diff --cached
```

Review `docs/project-omega` for sensitive evidence before staging. It contains no provider values or fixture credentials. Git baselines and staged integrity are recorded in the development status. Keep backups, diagnostic reports, `supabase/.temp`, `ALGOTECH_RELEASE_EVIDENCE/`, `dist`, local environment files, logs and tool metadata outside the release.

After an explicitly authorized commit and confirmation that this branch triggers only the protected Preview, the proposed command is `git push origin preview/algotech-platform`. Production promotion requires an owner-approved and reviewed PR from that branch to `main` and an explicitly approved deployment. Confirm that the Pages production branch is `main` before approving the PR. Verify the commit and deployment identifier in Pages.
