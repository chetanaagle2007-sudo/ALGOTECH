import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Bell,
  CreditCard,
  FileCheck2,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Receipt,
  Settings,
  ShieldCheck,
  Sun,
  UserCheck,
  Users,
  X,
  Inbox,
  History,
  ExternalLink,
} from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { useAuth } from '@/contexts/useAuth';
import { useTheme } from '@/contexts/useTheme';
import { cn } from '@/lib/utils';

interface PortalNavItem {
  label: string;
  to: string;
  icon: typeof LayoutDashboard;
  badge?: number;
}

export function PortalShell({
  mode,
  title,
  subtitle,
  actions,
  children,
}: {
  mode: 'client' | 'admin';
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isOffline, setIsOffline] = useState(() => (typeof navigator !== 'undefined' ? !navigator.onLine : false));
  const drawer = useRef<HTMLDialogElement>(null);
  const drawerButton = useRef<HTMLButtonElement>(null);
  const { profile, user, role, unreadNotifications, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const clientNav: PortalNavItem[] = [
    { label: 'Overview', to: '/client/dashboard', icon: LayoutDashboard },
    { label: 'Messages', to: '/client/messages', icon: MessageSquare },
    { label: 'Proposals', to: '/client/proposals', icon: FileCheck2 },
    { label: 'Projects', to: '/client/projects', icon: FolderKanban },
    { label: 'Invoices & Payments', to: '/client/invoices', icon: Receipt },
    { label: 'Trust & NDA', to: '/client/trust', icon: ShieldCheck },
    { label: 'Notifications', to: '/client/notifications', icon: Bell, badge: unreadNotifications },
    { label: 'Profile & Security', to: '/client/profile', icon: UserCheck },
  ];

  const adminNav: PortalNavItem[] = [
    { label: 'Overview', to: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Enquiries', to: '/admin/enquiries', icon: Inbox },
    { label: 'Clients', to: '/admin/clients', icon: Users },
    { label: 'Messages', to: '/admin/messages', icon: MessageSquare },
    { label: 'Proposals', to: '/admin/proposals', icon: FileCheck2 },
    { label: 'Projects', to: '/admin/projects', icon: FolderKanban },
    { label: 'Invoices', to: '/admin/invoices', icon: Receipt },
    { label: 'Payments', to: '/admin/payments', icon: CreditCard },
    { label: 'Notifications', to: '/admin/notifications', icon: Bell, badge: unreadNotifications },
    { label: 'Audit & Settings', to: '/admin/settings', icon: Settings },
  ];

  const navGroups = mode === 'admin'
    ? [
      { title: 'Operations', items: adminNav.slice(0, 6) },
      { title: 'Finance', items: adminNav.slice(6, 8) },
      { title: 'Administration', items: adminNav.slice(8) },
    ]
    : [
      { title: 'Your work', items: clientNav.slice(0, 4) },
      { title: 'Account', items: clientNav.slice(4) },
    ];

  useEffect(() => {
    const dialog = drawer.current;
    if (!dialog) return;
    if (sidebarOpen && !dialog.open) dialog.showModal();
    if (!sidebarOpen && dialog.open) dialog.close();
  }, [sidebarOpen]);

  useEffect(() => {
    const desktop = matchMedia('(min-width: 1024px)');
    const closeOnDesktop = () => { if (desktop.matches) setSidebarOpen(false); };
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, []);

  const handleSignOut = async () => {
    await signOut();
    navigate(mode === 'admin' ? '/admin/login' : '/client/login');
  };

  const sidebarContent = (
    <div className="flex min-h-full flex-col justify-between gap-4 bg-canvas px-3 py-4">
      <div>
        <div className="flex items-center justify-between px-2">
          <Link to={mode === 'admin' ? '/admin/dashboard' : '/client/dashboard'} onClick={() => setSidebarOpen(false)}>
            <BrandLogo />
          </Link>
          <span
            className={cn(
              'rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider',
              mode === 'admin'
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                : 'border-emerald/35 bg-emerald/10 text-emerald-bright',
            )}
          >
            {mode === 'admin' ? 'Admin' : 'Client'}
          </span>
        </div>

        <nav aria-label={`${mode} portal navigation`} className="mt-5 space-y-3.5">
          {navGroups.map(({ title: group, items }) => (
            <div key={group}>
              <p className="mb-1 px-3 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-muted/80">{group}</p>
              <ul className="space-y-0.5">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.to}>
              <NavLink
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'portal-nav-link flex min-h-10 items-center justify-between gap-2.5 rounded-r-md px-3 py-1.5 text-sm font-medium transition-colors',
                    !isActive && 'text-slate-muted hover:bg-panel hover:text-ink',
                  )
                }
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
                {item.badge != null && item.badge > 0 && (
                  <span className="rounded-full bg-emerald px-2 py-0.5 font-mono text-[11px] font-bold text-[#05130E] tabular-nums">
                    {item.badge}
                  </span>
                )}
              </NavLink>
              </li>
            );
          })}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="space-y-1 border-t border-line pt-3">
        <div className="rounded-lg border border-line bg-navy/80 px-3 py-2">
          <p className="truncate text-xs font-semibold text-ink">
            {profile?.full_name || user?.email || 'Authenticated User'}
          </p>
          <p className="truncate text-[11px] text-slate-muted">{user?.email}</p>
        </div>

        {mode === 'admin' ? (
          <Link
            to="/client/dashboard"
            className="flex min-h-9 items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-muted transition-colors hover:bg-navy hover:text-ink"
          >
            <History className="h-3.5 w-3.5" aria-hidden="true" />
            Switch to Client View
          </Link>
        ) : null}

        {mode === 'client' && role === 'admin' ? (
          <Link
            to="/admin/dashboard"
            onClick={() => setSidebarOpen(false)}
            className="flex min-h-9 items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium text-emerald-bright transition-colors hover:bg-navy"
          >
            <History className="h-3.5 w-3.5" aria-hidden="true" />
            Switch to Admin View
          </Link>
        ) : null}

        <Link
          to="/"
          className="flex min-h-9 items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-muted transition-colors hover:bg-navy hover:text-ink"
        >
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          Public Website
        </Link>

        <button
          type="button"
          onClick={handleSignOut}
          className="flex min-h-9 w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium text-rose-300 transition-colors hover:bg-rose-500/10"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-obsidian text-ink">
      <a href="#portal-content" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-emerald focus:px-4 focus:py-3 focus:text-obsidian">Skip to workspace</a>
      <div className="flex min-h-screen">
        {/* Desktop Sidebar */}
        <aside className="hidden w-60 shrink-0 border-r border-line bg-canvas lg:block xl:w-64">
          <div className="portal-sidebar-scroll sticky top-0 h-screen overflow-y-auto">{sidebarContent}</div>
        </aside>

        {/* Mobile Drawer */}
        <dialog ref={drawer} id="portal-drawer" aria-label="Portal navigation"
          onClose={() => { setSidebarOpen(false); drawerButton.current?.focus(); }}
          className="m-0 h-dvh max-h-none w-72 max-w-[90vw] overflow-y-auto border-r border-line-strong bg-canvas p-0 text-ink backdrop:bg-obsidian/80">
            <div className="min-h-full pt-12">
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close portal navigation"
                className="absolute top-3 right-3 flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-navy text-ink hover:border-emerald/50"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
              {sidebarContent}
            </div>
        </dialog>

        {/* Main Workspace */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="border-b border-line bg-panel">
            <div className={cn('mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-4 px-4 py-5 sm:px-6 sm:py-7 lg:px-8',
              actions && 'md:grid-cols-[minmax(0,1fr)_auto_auto]')}>
              <div className="flex min-w-0 items-start gap-3">
                <button
                  type="button"
                  ref={drawerButton}
                  onClick={() => setSidebarOpen(true)}
                  aria-label="Open portal navigation"
                  aria-controls="portal-drawer"
                  aria-expanded={sidebarOpen}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-navy text-ink lg:hidden"
                >
                  <Menu className="h-5 w-5" aria-hidden="true" />
                </button>
                <div className="min-w-0">
                  <p className="mb-1 flex flex-wrap items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-slate-muted">
                    <span className="text-emerald-bright">{mode === 'admin' ? 'Administration' : 'Client workspace'}</span>
                    <span aria-hidden="true">/</span>
                    <span className="truncate normal-case tracking-normal">{title}</span>
                  </p>
                  <h1 className="break-words font-display text-[1.4rem] leading-tight font-semibold tracking-[-0.025em] text-ink sm:text-[2rem]">{title}</h1>
                  {subtitle && <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-muted">{subtitle}</p>}
                </div>
              </div>

              {actions && <div className="col-span-2 row-start-2 md:col-span-1 md:col-start-2 md:row-start-1">{actions}</div>}
              <div className={cn('col-start-2 row-start-1 flex justify-end gap-2', actions && 'md:col-start-3')}>
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                  className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-line bg-navy text-slate-muted transition-colors hover:border-emerald/55 hover:text-emerald-bright"
                >
                  {theme === 'dark' ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
                </button>
                <Link
                  to={`/${mode}/notifications`}
                  aria-label="Notifications"
                  className="relative inline-flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-navy text-slate-muted transition-colors hover:border-emerald/55 hover:text-emerald-bright"
                >
                  <Bell className="h-4 w-4" aria-hidden="true" />
                  {unreadNotifications > 0 && (
                    <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-emerald-bright" />
                  )}
                </Link>
              </div>
            </div>
          </header>

          {isOffline && (
            <div
              role="status"
              aria-live="polite"
              className="border-b border-amber-500/45 bg-amber-500/15 px-4 py-2.5 text-center text-xs font-medium text-ink sm:px-6"
            >
              You appear to be offline. Changes and form submissions cannot be saved until your connection returns.
            </div>
          )}

          <main id="portal-content" tabIndex={-1} className="portal-content mx-auto w-full min-w-0 max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
