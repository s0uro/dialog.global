import { House, LogOut, Settings } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, Outlet } from 'react-router';
import { LanguageSwitcher } from '../../components/LanguageSwitcher.tsx';
import { cn } from '../../lib/cn.ts';
import { useSignOut } from '../auth/session.ts';

/** Shell for signed-in pages. */
export function AppLayout() {
  const { t } = useTranslation(['account', 'auth', 'common']);
  const signOut = useSignOut();

  const navItem = ({ isActive }: { isActive: boolean }) =>
    cn(
      'inline-flex min-h-11 items-center gap-2 rounded-md px-3 font-medium transition-colors',
      isActive ? 'bg-info-surface text-navy' : 'text-text hover:bg-background',
    );

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:px-4 focus:py-2 focus:text-navy focus:shadow-overlay"
      >
        {t('common:skipToContent')}
      </a>
      <header className="sticky top-0 z-40 border-b border-border bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6">
          <Link to="/app" className="flex min-h-11 items-center gap-2 text-xl font-bold text-navy">
            <img src="/favicon.svg" alt="" width={32} height={32} />
            {t('common:appName')}
          </Link>
          <nav
            aria-label={t('navigation:mainNavigation')}
            className="order-last flex w-full gap-1 sm:order-none sm:w-auto"
          >
            <NavLink to="/app" end className={navItem}>
              <House aria-hidden="true" size={18} />
              {t('nav.home')}
            </NavLink>
            <NavLink to="/app/settings" className={navItem}>
              <Settings aria-hidden="true" size={18} />
              {t('nav.settings')}
            </NavLink>
          </nav>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <button
              type="button"
              onClick={() => signOut.mutate()}
              disabled={signOut.isPending}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-3 font-medium text-text hover:bg-background disabled:opacity-60"
            >
              <LogOut aria-hidden="true" size={18} />
              <span>{t('auth:signOut')}</span>
            </button>
          </div>
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <Outlet />
        </div>
      </main>
      <footer className="border-t border-border bg-surface">
        <p className="mx-auto max-w-6xl px-4 py-6 text-sm text-text-muted sm:px-6">
          {t('common:medicalDisclaimer')}
        </p>
      </footer>
    </div>
  );
}
