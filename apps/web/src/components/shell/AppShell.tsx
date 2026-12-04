import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, useMatches } from 'react-router';
import { useCurrentUser } from '../../features/auth/session.ts';
import { cn } from '../../lib/cn.ts';
import { Dialog } from '../ui/Dialog.tsx';
import { Sidebar } from './Sidebar.tsx';
import { Topbar } from './Topbar.tsx';

const COLLAPSED_KEY = 'dialog.sidebarCollapsed';

/** Route handle used by the shell for the top-bar title. */
export interface ShellHandle {
  titleKey: string;
}

function useShellTitle(): string {
  const { t } = useTranslation('shell');
  const matches = useMatches();
  const handle = [...matches].reverse().find((m) => (m.handle as ShellHandle | undefined)?.titleKey)
    ?.handle as ShellHandle | undefined;
  return handle ? t(handle.titleKey) : '';
}

/**
 * Signed-in application shell.
 * ≥ 1024 px: persistent sidebar (collapsible to an icon rail, remembered per browser).
 * < 1024 px: the sidebar becomes a modal drawer opened from the top bar.
 */
export function AppShell() {
  const { t } = useTranslation(['shell', 'common']);
  const { data: user } = useCurrentUser();
  const title = useShellTitle();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSED_KEY) === '1');

  if (!user) return null; // RequireAuth renders the shell only for a signed-in user.

  const toggleCollapsed = () => {
    setCollapsed((value) => {
      localStorage.setItem(COLLAPSED_KEY, value ? '0' : '1');
      return !value;
    });
  };

  return (
    <div className="flex min-h-dvh bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-surface focus:px-4 focus:py-2 focus:text-navy focus:shadow-overlay"
      >
        {t('common:skipToContent')}
      </a>
      {/* The outer column stretches with the page so the white sidebar surface never ends
          above the fold; the inner aside stays pinned to the viewport. */}
      <div className="hidden shrink-0 border-r border-border bg-surface lg:block">
        <aside className={cn('sticky top-0 h-dvh', collapsed ? 'w-[72px]' : 'w-64')}>
          <Sidebar user={user} collapsed={collapsed} onToggleCollapsed={toggleCollapsed} />
        </aside>
      </div>
      <Dialog
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={t('sidebar.menuTitle')}
        hideTitle
        variant="drawer"
        className="lg:hidden"
      >
        <div className="-m-5 h-[calc(100dvh-4rem)]">
          <Sidebar user={user} onNavigate={() => setDrawerOpen(false)} />
        </div>
      </Dialog>
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar title={title} user={user} onOpenMenu={() => setDrawerOpen(true)} />
        <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
          <div className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 lg:py-8">
            <Outlet />
          </div>
        </main>
        <footer className="border-t border-border bg-surface">
          <p className="mx-auto max-w-[1200px] px-4 py-5 text-caption text-text-secondary sm:px-6">
            {t('common:medicalDisclaimer')}
          </p>
        </footer>
      </div>
    </div>
  );
}
