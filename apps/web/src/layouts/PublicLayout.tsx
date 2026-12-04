import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, useLocation } from 'react-router';
import { useCurrentUser } from '../features/auth/session.ts';
import { PublicFooter } from './public/PublicFooter.tsx';
import { PublicHeader } from './public/PublicHeader.tsx';
import type { PublicAction } from './public/navigation.ts';

export function PublicLayout() {
  const { t } = useTranslation(['common', 'landing', 'auth']);
  const session = useCurrentUser();
  const { pathname } = useLocation();

  // Localised title and description for the homepage; other public pages set their own titles.
  useEffect(() => {
    if (pathname !== '/') return;
    document.title = t('landing:meta.title');
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute('content', t('landing:meta.description'));
  }, [pathname, t]);

  const actions: PublicAction[] = session.data
    ? [{ to: '/app', label: t('auth:openApp'), primary: true }]
    : [
        { to: '/login', label: t('landing:nav.login') },
        { to: '/register', label: t('landing:nav.getStarted'), primary: true },
      ];

  return (
    <div className="relative flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:px-4 focus:py-2 focus:text-navy focus:shadow-overlay"
      >
        {t('skipToContent')}
      </a>
      <PublicHeader actions={actions} />
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        <Outlet />
      </main>
      <PublicFooter />
    </div>
  );
}
