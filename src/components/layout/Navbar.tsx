import { useEffect, useRef, useState } from 'react';
import { Menu, X, ArrowRight, UserCheck } from 'lucide-react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { LinkButton } from '@/components/ui/Button';
import { useAuth } from '@/contexts/useAuth';
import { SITE_CONFIG } from '@/data/site';
import { cn } from '@/lib/utils';

export function Navbar() {
  const [openPathKey, setOpenPathKey] = useState<string | null>(null);
  const location = useLocation();
  const { user, role } = useAuth();
  const currentPathKey = `${location.pathname}${location.hash}`;
  const mobileMenuOpen = openPathKey === currentPathKey;
  const menuButton = useRef<HTMLButtonElement>(null);

  const portalTarget = user ? (role === 'admin' ? '/admin/dashboard' : '/client/dashboard') : '/client/login';
  const portalLabel = user ? (role === 'admin' ? 'Admin' : 'Portal') : 'Client Login';

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenPathKey(null);
        menuButton.current?.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-line/90 bg-[#090B10]/92 backdrop-blur-md supports-[backdrop-filter]:bg-[#090B10]/82">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:h-[72px] sm:px-6 lg:px-8">
        <Link
          to="/"
          onClick={() => setOpenPathKey(null)}
          className="inline-flex min-h-[44px] items-center rounded-lg py-1 focus-visible:outline-2 focus-visible:outline-[#34D399]"
        >
          <BrandLogo />
          <span className="sr-only">Home</span>
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-1 xl:flex">
          {SITE_CONFIG.navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                cn(
                  'inline-flex min-h-11 items-center rounded-sm border-b-2 border-transparent px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'border-b-emerald-bright text-ink'
                    : 'text-[#94A3B8] hover:bg-[#101827] hover:text-[#F8FAFC]',
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-2.5 xl:flex">
          <LinkButton to={portalTarget} size="sm" variant="secondary">
            <UserCheck className="h-4 w-4 text-[#34D399]" aria-hidden="true" />
            {portalLabel}
          </LinkButton>
          {!user && (
            <Link
              to="/admin/login"
              className="inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap rounded-lg px-2 text-xs font-medium text-[#94A3B8] transition-colors hover:bg-[#101827] hover:text-[#34D399] focus-visible:outline-2 focus-visible:outline-[#34D399]"
            >
              Admin Login
            </Link>
          )}
          <LinkButton to="/quote" size="sm" variant="primary">
            Request a Quote
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </LinkButton>
        </div>

        <button
          type="button"
          ref={menuButton}
          onClick={() => setOpenPathKey((prev) => (prev === currentPathKey ? null : currentPathKey))}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-navigation-drawer"
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#1E293B] bg-[#101827] text-[#F8FAFC] transition-colors hover:border-[#10B981]/50 xl:hidden"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
        </button>
      </div>

      {mobileMenuOpen && (
        <div
          id="mobile-navigation-drawer"
          className="max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-y-contain border-t border-line bg-[#0b121c] px-4 py-4 xl:hidden"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {SITE_CONFIG.navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setOpenPathKey(null)}
                className={({ isActive }) =>
                  cn(
                    'flex min-h-11 items-center border-l-2 border-transparent px-3.5 py-2.5 text-base font-medium transition-colors',
                    isActive
                      ? 'border-l-emerald-bright bg-[#16312e] text-emerald-bright'
                      : 'text-[#94A3B8] hover:bg-[#101827] hover:text-[#F8FAFC]',
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
            <div className="mt-3 space-y-2 border-t border-[#1E293B] pt-3">
              <LinkButton to={portalTarget} size="md" variant="secondary" className="w-full" onClick={() => setOpenPathKey(null)}>
                <UserCheck className="h-4 w-4 text-[#34D399]" aria-hidden="true" />
                {portalLabel}
              </LinkButton>
              {!user && (
                <Link
                  to="/admin/login"
                  onClick={() => setOpenPathKey(null)}
                  className="flex min-h-[44px] w-full items-center justify-center rounded-lg border border-[#263449] px-4 text-sm font-medium text-[#94A3B8] hover:border-[#10B981] hover:text-[#34D399] focus-visible:outline-2 focus-visible:outline-[#34D399]"
                >
                  Admin Login
                </Link>
              )}
              <LinkButton to="/quote" size="md" variant="primary" className="w-full" onClick={() => setOpenPathKey(null)}>
                Request a Quote
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </LinkButton>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
