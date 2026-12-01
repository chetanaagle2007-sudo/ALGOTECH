import { useState, type ReactNode } from 'react';
import {
  Bell,
  CreditCard,
  FileCheck2,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Receipt,
  Settings,
  ShieldCheck,
  UserCheck,
  Users,
  X,
  Inbox,
  History,
  ExternalLink,
} from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { useAuth } from '@/contexts/AuthContext';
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
  const { profile, user, unreadNotifications, signOut } = useAuth();
  const navigate = useNavigate();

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
    { label: 'Audit & Settings', to: '/admin/settings', icon: Settings },
  ];

  const navItems = mode === 'admin' ? adminNav : clientNav;

  const handleSignOut = async () => {
    await signOut();
    navigate(mode === 'admin' ? '/admin/login' : '/client/login');
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#090B10] px-3 py-5">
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
                : 'border-[#10B981]/35 bg-[#10B981]/10 text-[#34D399]',
            )}
          >
            {mode === 'admin' ? 'Admin' : 'Client'}
          </span>
        </div>

        <nav aria-label={`${mode} portal navigation`} className="mt-6 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'flex min-h-[44px] items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'border border-[#10B981]/35 bg-[#10B981]/12 text-[#34D399]'
                      : 'text-[#94A3B8] hover:bg-[#101827] hover:text-[#F8FAFC]',
                  )
                }
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
                {item.badge != null && item.badge > 0 && (
                  <span className="rounded-full bg-[#10B981] px-2 py-0.5 font-mono text-[11px] font-bold text-[#05130E]">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-[#1E293B] pt-4">
        <div className="rounded-xl border border-[#1E293B] bg-[#101827]/70 px-3 py-2.5">
          <p className="truncate text-xs font-semibold text-[#F8FAFC]">
            {profile?.full_name || user?.email || 'Authenticated User'}
          </p>
          <p className="truncate text-[11px] text-[#94A3B8]">{user?.email}</p>
        </div>

        {mode === 'admin' ? (
          <Link
            to="/client/dashboard"
            className="flex min-h-[44px] items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#94A3B8] transition-colors hover:bg-[#101827] hover:text-[#F8FAFC]"
          >
            <History className="h-4 w-4" aria-hidden="true" />
            Switch to Client View
          </Link>
        ) : null}

        <Link
          to="/"
          className="flex min-h-[44px] items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#94A3B8] transition-colors hover:bg-[#101827] hover:text-[#F8FAFC]"
        >
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
          Public Website
        </Link>

        <button
          type="button"
          onClick={handleSignOut}
          className="flex min-h-[44px] w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-rose-300 transition-colors hover:bg-rose-500/10"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#090B10] text-[#F8FAFC]">
      <div className="flex min-h-screen">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-[#1E293B] lg:block">
          <div className="sticky top-0 h-screen overflow-y-auto">{sidebarContent}</div>
        </aside>

        {/* Mobile Drawer */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div className="fixed inset-0 bg-[#090B10]/80 backdrop-blur-xs" onClick={() => setSidebarOpen(false)} />
            <div className="relative z-10 w-72 max-w-[85vw] border-r border-[#1E293B] bg-[#090B10]">
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close portal navigation"
                className="absolute top-3 right-3 flex h-11 w-11 items-center justify-center rounded-lg border border-[#1E293B] bg-[#101827] text-[#F8FAFC]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
              {sidebarContent}
            </div>
          </div>
        )}

        {/* Main Workspace */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-[#1E293B] bg-[#090B10]/90 backdrop-blur-md">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSidebarOpen(true)}
                  aria-label="Open portal navigation"
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#1E293B] bg-[#101827] text-[#F8FAFC] lg:hidden"
                >
                  <Menu className="h-5 w-5" aria-hidden="true" />
                </button>
                <div className="min-w-0">
                  <h1 className="truncate font-display text-lg font-bold text-[#F8FAFC] sm:text-xl">{title}</h1>
                  {subtitle && <p className="truncate text-xs text-[#94A3B8]">{subtitle}</p>}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2.5">
                {actions}
                <Link
                  to="/client/notifications"
                  aria-label="Notifications"
                  className="relative inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#1E293B] bg-[#101827] text-[#94A3B8] transition-colors hover:border-[#10B981]/50 hover:text-[#34D399]"
                >
                  <Bell className="h-4 w-4" aria-hidden="true" />
                  {unreadNotifications > 0 && (
                    <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-[#34D399]" />
                  )}
                </Link>
              </div>
            </div>
          </header>

          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
