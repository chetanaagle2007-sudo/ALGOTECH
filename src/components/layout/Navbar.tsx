import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Menu, Moon, Sun, UserCheck, X } from 'lucide-react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { LinkButton } from '@/components/ui/Button';
import { useAuth } from '@/contexts/useAuth';
import { useTheme } from '@/contexts/useTheme';
import { SITE_CONFIG } from '@/data/site';
import { cn } from '@/lib/utils';

export function Navbar() {
  const [openPathKey, setOpenPathKey] = useState<string | null>(null);
  const location = useLocation();
  const { user, role } = useAuth();
  const { theme, toggleTheme } = useTheme();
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
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-6 lg:px-8">
      <div className="floating-nav-shell mx-auto max-w-7xl rounded-2xl px-4 sm:px-5">
        <div className="flex h-14 items-center justify-between gap-3 sm:h-16">
          <Link
            to="/"
            onClick={() => setOpenPathKey(null)}
            className="inline-flex min-h-[44px] shrink-0 items-center rounded-lg py-1"
          >
            <BrandLogo />
            <span className="sr-only">Home</span>
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-0.5 xl:flex">
            {SITE_CONFIG.navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'inline-flex min-h-[40px] items-center rounded-xl px-3 py-1.5 text-sm font-medium transition-all',
                    isActive
                      ? 'bg-emerald/12 text-emerald-bright'
                      : 'text-slate-muted hover:bg-navy hover:text-ink',
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-2 xl:flex">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-line bg-navy text-slate-muted transition-colors hover:border-emerald/55 hover:text-emerald-bright"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
            </button>
            <LinkButton to={portalTarget} size="sm" variant="secondary" className="min-h-[40px] rounded-xl px-3.5">
              <UserCheck className="h-4 w-4 text-emerald-bright" aria-hidden="true" />
              {portalLabel}
            </LinkButton>
            {!user && (
              <Link
                to="/admin/login"
                className="inline-flex min-h-[40px] shrink-0 items-center whitespace-nowrap rounded-xl px-2.5 text-xs font-medium text-slate-muted transition-colors hover:bg-navy hover:text-emerald-bright"
              >
                Admin Login
              </Link>
            )}
            <LinkButton to="/quote" size="sm" variant="primary" className="min-h-[40px] rounded-xl px-4">
              Request a Quote
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </LinkButton>
          </div>

          <div className="flex items-center gap-2 xl:hidden">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-line bg-navy text-ink transition-colors hover:border-emerald/55"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
            </button>
            <button
              type="button"
              ref={menuButton}
              onClick={() => setOpenPathKey((prev) => (prev === currentPathKey ? null : currentPathKey))}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation-drawer"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-line bg-navy text-ink transition-colors hover:border-emerald/55"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div
            id="mobile-navigation-drawer"
            className="max-h-[calc(100dvh-5.5rem)] overflow-y-auto overscroll-y-contain border-t border-line py-4 xl:hidden"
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
                      'flex min-h-11 items-center rounded-xl px-3.5 py-2.5 text-base font-medium transition-colors',
                      isActive
                        ? 'bg-emerald/15 text-emerald-bright'
                        : 'text-slate-muted hover:bg-navy hover:text-ink',
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
            <div className="mt-4 flex flex-col gap-2 border-t border-line pt-4">
              <LinkButton to="/quote" size="md" variant="primary" onClick={() => setOpenPathKey(null)} className="w-full">
                Request a Quote
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </LinkButton>
              <LinkButton to={portalTarget} size="md" variant="secondary" onClick={() => setOpenPathKey(null)} className="w-full">
                <UserCheck className="h-4 w-4 text-emerald-bright" aria-hidden="true" />
                {portalLabel}
              </LinkButton>
              {!user && (
                <Link
                  to="/admin/login"
                  onClick={() => setOpenPathKey(null)}
                  className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line bg-panel px-4 text-sm font-medium text-slate-muted hover:border-emerald/55 hover:text-emerald-bright"
                >
                  Admin Login
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
