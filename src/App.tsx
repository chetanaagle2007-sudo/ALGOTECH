import { lazy, Suspense, useEffect, type ComponentType } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { AuthGuard, WorkspaceLanding } from '@/components/portal/AuthGuard';
import { AuthProvider } from '@/contexts/AuthContext';
import { AnalyticsConsentProvider } from '@/contexts/AnalyticsConsentContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { preloadedPublicPages, publicPages } from '@/data/publicRoutes';

const lazyPublicPages = new Map<string, ComponentType>();
function getPublicPage(path: string, load: () => Promise<{ default: ComponentType }>): ComponentType {
  const preloaded = preloadedPublicPages.get(path);
  if (preloaded) return preloaded;
  let component = lazyPublicPages.get(path);
  if (!component) {
    component = lazy(load);
    lazyPublicPages.set(path, component);
  }
  return component;
}
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));

const ClientLoginPage = lazy(() =>
  import('@/pages/client/ClientAuthPages').then((m) => ({ default: m.ClientLoginPage })),
);
const ClientRegisterPage = lazy(() =>
  import('@/pages/client/ClientAuthPages').then((m) => ({ default: m.ClientRegisterPage })),
);
const ForgotPasswordPage = lazy(() =>
  import('@/pages/client/ClientAuthPages').then((m) => ({ default: m.ForgotPasswordPage })),
);
const ResetPasswordPage = lazy(() =>
  import('@/pages/client/ClientAuthPages').then((m) => ({ default: m.ResetPasswordPage })),
);
const AdminLoginPage = lazy(() =>
  import('@/pages/client/ClientAuthPages').then((m) => ({ default: m.AdminLoginPage })),
);

const ClientDashboardPage = lazy(() => import('@/pages/client/ClientDashboardPage'));
const ClientProfilePage = lazy(() => import('@/pages/client/ClientProfilePage'));
const ClientMessagesPage = lazy(() => import('@/pages/client/ClientMessagesPage'));
const ClientProposalsPage = lazy(() => import('@/pages/client/ClientProposalsPage'));
const ClientProjectsPage = lazy(() => import('@/pages/client/ClientProjectsPage'));
const ClientInvoicesPage = lazy(() => import('@/pages/client/ClientInvoicesPage'));
const ClientNotificationsPage = lazy(() => import('@/pages/client/ClientNotificationsPage'));
const ClientTrustPage = lazy(() => import('@/pages/client/ClientTrustPage'));

const AdminDashboardPage = lazy(() => import('@/pages/admin/AdminDashboardPage'));
const AdminClientsPage = lazy(() => import('@/pages/admin/AdminClientsPage'));
const AdminEnquiriesPage = lazy(() => import('@/pages/admin/AdminEnquiriesPage'));
const AdminMessagesPage = lazy(() => import('@/pages/admin/AdminMessagesPage'));
const AdminProposalsPage = lazy(() => import('@/pages/admin/AdminProposalsPage'));
const AdminProjectsPage = lazy(() => import('@/pages/admin/AdminProjectsPage'));
const AdminInvoicesPage = lazy(() => import('@/pages/admin/AdminInvoicesPage'));
const AdminPaymentsPage = lazy(() => import('@/pages/admin/AdminPaymentsPage'));
const AdminSettingsPage = lazy(() => import('@/pages/admin/AdminSettingsPage'));

function RouteFallback() {
  return (
    <div className="mx-auto flex min-h-[50vh] max-w-7xl items-center justify-center px-4 py-16">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-line border-t-emerald-bright" aria-label="Loading page" />
    </div>
  );
}

export default function App() {
  useEffect(() => {
    document.getElementById('root')?.removeAttribute('data-static-page');
  }, []);

  return (
    <ThemeProvider>
      <AnalyticsConsentProvider>
        <AuthProvider>
          <BrowserRouter>
            <Suspense fallback={<RouteFallback />}>
              <Routes>
                {/* Public Website Routes */}
                {Object.entries(publicPages).map(([path, load]) => {
                  const Page = getPublicPage(path, load);
                  return <Route key={path} path={path} element={<Layout><Page /></Layout>} />;
                })}

              {/* Auth Routes */}
              <Route path="/client/login" element={<ClientLoginPage />} />
              <Route path="/client/register" element={<ClientRegisterPage />} />
              <Route path="/client/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/client/reset-password" element={<ResetPasswordPage />} />
              <Route path="/admin/login" element={<AdminLoginPage />} />

              {/* Protected Client Portal Routes */}
              <Route path="/workspace" element={<AuthGuard><WorkspaceLanding /></AuthGuard>} />
              <Route path="/client/dashboard" element={<AuthGuard><ClientDashboardPage /></AuthGuard>} />
              <Route path="/client/profile" element={<AuthGuard><ClientProfilePage /></AuthGuard>} />
              <Route path="/client/messages" element={<AuthGuard><ClientMessagesPage /></AuthGuard>} />
              <Route path="/client/proposals" element={<AuthGuard><ClientProposalsPage /></AuthGuard>} />
              <Route path="/client/projects" element={<AuthGuard><ClientProjectsPage /></AuthGuard>} />
              <Route path="/client/invoices" element={<AuthGuard><ClientInvoicesPage /></AuthGuard>} />
              <Route path="/client/notifications" element={<AuthGuard><ClientNotificationsPage /></AuthGuard>} />
              <Route path="/client/trust" element={<AuthGuard><ClientTrustPage /></AuthGuard>} />

              {/* Protected Administrator Workspace Routes */}
              <Route path="/admin" element={<AuthGuard requireAdmin><AdminDashboardPage /></AuthGuard>} />
              <Route path="/admin/dashboard" element={<AuthGuard requireAdmin><AdminDashboardPage /></AuthGuard>} />
              <Route path="/admin/clients" element={<AuthGuard requireAdmin><AdminClientsPage /></AuthGuard>} />
              <Route path="/admin/enquiries" element={<AuthGuard requireAdmin><AdminEnquiriesPage /></AuthGuard>} />
              <Route path="/admin/messages" element={<AuthGuard requireAdmin><AdminMessagesPage /></AuthGuard>} />
              <Route path="/admin/proposals" element={<AuthGuard requireAdmin><AdminProposalsPage /></AuthGuard>} />
              <Route path="/admin/projects" element={<AuthGuard requireAdmin><AdminProjectsPage /></AuthGuard>} />
              <Route path="/admin/invoices" element={<AuthGuard requireAdmin><AdminInvoicesPage /></AuthGuard>} />
              <Route path="/admin/payments" element={<AuthGuard requireAdmin><AdminPaymentsPage /></AuthGuard>} />
              <Route path="/admin/settings" element={<AuthGuard requireAdmin><AdminSettingsPage /></AuthGuard>} />
              <Route path="/admin/notifications" element={<AuthGuard requireAdmin><ClientNotificationsPage mode="admin" /></AuthGuard>} />

              <Route path="*" element={<Layout><NotFoundPage /></Layout>} />
            </Routes>
          </Suspense>
        </BrowserRouter>
        </AuthProvider>
      </AnalyticsConsentProvider>
    </ThemeProvider>
  );
}
