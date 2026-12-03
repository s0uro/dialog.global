import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Outlet } from 'react-router';
import { LanguageSwitcher } from '../components/LanguageSwitcher.tsx';

export function PublicLayout() {
  const { t } = useTranslation();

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
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link to="/" className="flex min-h-11 items-center gap-2 text-xl font-bold text-navy">
            <img src="/favicon.svg" alt="" width={32} height={32} />
            {t('appName')}
          </Link>
          <LanguageSwitcher />
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Outlet />
      </main>
      <footer className="border-t border-border bg-surface">
        <p className="mx-auto max-w-6xl px-4 py-6 text-sm text-text-muted">
          {t('medicalDisclaimer')}
        </p>
      </footer>
    </div>
  );
}
