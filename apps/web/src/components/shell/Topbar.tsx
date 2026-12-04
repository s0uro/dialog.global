import { formatDateTime } from '@glucotrack/i18n';
import type { CurrentUser } from '@glucotrack/shared-types';
import { Bell, LogOut, Menu, Settings } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSignOut } from '../../features/auth/session.ts';
import { LanguageSwitcher } from '../LanguageSwitcher.tsx';
import { Dialog } from '../ui/Dialog.tsx';
import { DropdownMenu } from '../ui/DropdownMenu.tsx';
import { initials } from './Sidebar.tsx';

interface TopbarProps {
  title: string;
  user: CurrentUser;
  onOpenMenu: () => void;
}

const iconButton =
  'inline-flex size-11 items-center justify-center rounded-md text-text-secondary hover:bg-background hover:text-navy';

export function Topbar({ title, user, onOpenMenu }: TopbarProps) {
  const { t, i18n } = useTranslation(['shell', 'auth']);
  const signOut = useSignOut();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const today = formatDateTime(
    new Date(),
    i18n.resolvedLanguage ?? 'en',
    Intl.DateTimeFormat().resolvedOptions().timeZone,
    {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    },
  );

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-2 border-b border-border bg-surface px-3 sm:px-6">
      <button
        type="button"
        onClick={onOpenMenu}
        aria-label={t('sidebar.openMenu')}
        className={`${iconButton} lg:hidden`}
      >
        <Menu aria-hidden="true" size={22} />
      </button>
      <div className="min-w-0 flex-1">
        {/* The page's own h1 carries the heading; this is a persistent context label. */}
        <p className="truncate text-h3 text-navy" aria-hidden="true">
          {title}
        </p>
        <p className="hidden truncate text-caption text-text-secondary md:block">
          <time dateTime={new Date().toISOString().slice(0, 10)}>{today}</time>
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        <button
          type="button"
          onClick={() => setNotificationsOpen(true)}
          aria-label={t('topbar.notifications')}
          className={iconButton}
        >
          <Bell aria-hidden="true" size={20} />
        </button>
        <div className="hidden sm:block">
          <LanguageSwitcher />
        </div>
        <DropdownMenu
          label={t('topbar.userMenu')}
          triggerClassName="inline-flex size-11 items-center justify-center rounded-full hover:bg-background"
          trigger={
            <span
              aria-hidden="true"
              className="flex size-9 items-center justify-center rounded-full bg-navy text-label text-on-primary"
            >
              {initials(user)}
            </span>
          }
          header={
            <>
              <p className="text-caption text-text-secondary">{t('topbar.signedInAs')}</p>
              <p className="truncate text-label text-text">{user.email}</p>
              <div className="mt-3 sm:hidden">
                <LanguageSwitcher />
              </div>
            </>
          }
          items={[
            {
              id: 'settings',
              label: t('nav.settings'),
              icon: <Settings aria-hidden="true" size={18} />,
              to: '/app/settings',
            },
            {
              id: 'signout',
              label: t('auth:signOut'),
              icon: <LogOut aria-hidden="true" size={18} />,
              onSelect: () => signOut.mutate(),
            },
          ]}
        />
      </div>
      <Dialog
        open={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        title={t('topbar.notifications')}
      >
        <p className="text-h3 text-navy">{t('topbar.noNotificationsTitle')}</p>
        <p className="mt-1 text-body text-text-secondary">{t('topbar.noNotificationsBody')}</p>
      </Dialog>
    </header>
  );
}
