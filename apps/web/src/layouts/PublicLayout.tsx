import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Outlet } from 'react-router';
import { LanguageSwitcher } from '../components/LanguageSwitcher.tsx';
import { useCurrentUser } from '../features/auth/session.ts';

const primaryLink =
  'min-h-11 items-center whitespace-nowrap rounded-md bg-navy px-4 font-semibold text-on-primary hover:bg-navy-hover';

export function PublicLayout() {
  const { t } = useTranslation(['common', 'landing', 'auth']);
  const session = useCurrentUser();

  useEffect(() => {
    document.title = t('appName');
  }, [t]);

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:px-4 focus:py-2 focus:text-navy focus:shadow-overlay"
      >
        {t('skipToContent')}
      </a>
      <header className="sticky top-0 z-40 border-b border-border bg-surface/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link
            to="/"
            className="flex min-h-11 min-w-0 items-center gap-2 text-xl font-bold text-navy"
          >
            <img src="/favicon.svg" alt="" width={32} height={32} className="shrink-0" />
            {/* On very narrow phones the name truncates rather than pushing actions off-screen. */}
            <span className="truncate">{t('appName')}</span>
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <LanguageSwitcher />
            {session.data ? (
              <Link to="/app" className={`inline-flex ${primaryLink}`}>
                {t('auth:openApp')}
              </Link>
            ) : (
              <>
                {/* Phones: one short action (sign-in links to registration); wider screens: both. */}
                <Link to="/login" className={`inline-flex sm:hidden ${primaryLink}`}>
                  {t('auth:signIn')}
                </Link>
                <Link
                  to="/login"
                  className="hidden min-h-11 items-center whitespace-nowrap rounded-md px-3 font-semibold text-navy hover:bg-background sm:inline-flex"
                >
                  {t('auth:signIn')}
                </Link>
                <Link to="/register" className={`hidden sm:inline-flex ${primaryLink}`}>
                  {t('auth:createAccount')}
                </Link>
              </>
            )}
          </div>
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        <Outlet />
      </main>
      <footer className="bg-navy text-on-primary">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-12 sm:px-6">
          <div className="flex items-center gap-2 text-xl font-bold">
            <img
              src="/favicon.svg"
              alt=""
              width={32}
              height={32}
              className="rounded-md ring-1 ring-white/30"
            />
            {t('appName')}
          </div>
          <p className="font-semibold">{t('tagline')}</p>
          <p className="max-w-3xl text-sm leading-relaxed text-white/85">
            {t('medicalDisclaimer')}
          </p>
          <p className="border-t border-white/20 pt-6 text-sm text-white/85">
            {t('landing:footer.rights', { year: new Date().getFullYear() })}
          </p>
        </div>
      </footer>
    </div>
  );
}
