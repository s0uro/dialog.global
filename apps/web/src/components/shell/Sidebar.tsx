import type { CurrentUser } from '@glucotrack/shared-types';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink } from 'react-router';
import { cn } from '../../lib/cn.ts';
import { Tooltip } from '../ui/Tooltip.tsx';
import { primaryNav, secondaryNav, type NavItem } from './navigation.ts';

interface SidebarProps {
  user: CurrentUser;
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
  /** Called after a navigation (closes the mobile drawer). */
  onNavigate?: () => void;
}

export function initials(user: CurrentUser): string {
  const source = user.displayName?.trim() || user.email;
  return source
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('');
}

function NavEntry({
  item,
  collapsed,
  onNavigate,
}: {
  item: NavItem;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const { t } = useTranslation('shell');
  const label = t(`nav.${item.id}`);
  const planned = item.availability !== 'available';
  const Icon = item.icon;
  const link = (props: object = {}) => (
    <NavLink
      to={item.to}
      end={item.to === '/app'}
      onClick={onNavigate}
      aria-label={collapsed ? (planned ? `${label} (${t('nav.planned')})` : label) : undefined}
      className={({ isActive }) =>
        cn(
          'group flex min-h-11 items-center gap-3 rounded-md px-3 text-label transition-colors',
          collapsed && 'justify-center px-0',
          isActive ? 'bg-navy-subtle text-navy' : 'text-text hover:bg-background hover:text-navy',
        )
      }
      {...props}
    >
      {({ isActive }) => (
        <>
          <span
            aria-hidden="true"
            className={cn(
              'h-5 w-1 shrink-0 rounded-full',
              isActive ? 'bg-navy' : 'bg-transparent',
              collapsed && 'hidden',
            )}
          />
          <Icon aria-hidden="true" size={20} className="shrink-0" />
          {!collapsed && (
            <>
              {/* Status sits under the label so long labels (Greek, "Insulin & Medication") keep the full width. */}
              <span className="min-w-0 flex-1 break-words">
                <span className="block leading-tight">{label}</span>
                {planned && (
                  <span className="block text-caption text-text-muted">{t('nav.planned')}</span>
                )}
              </span>
            </>
          )}
        </>
      )}
    </NavLink>
  );
  return (
    <li>
      {collapsed ? (
        <Tooltip side="right" content={planned ? `${label} · ${t('nav.planned')}` : label}>
          {(props) => link(props)}
        </Tooltip>
      ) : (
        link()
      )}
    </li>
  );
}

/** Product navigation. White surface, so `text-secondary` is allowed here. */
export function Sidebar({ user, collapsed = false, onToggleCollapsed, onNavigate }: SidebarProps) {
  const { t } = useTranslation(['shell', 'common']);
  return (
    <div className="flex h-full flex-col bg-surface">
      <div
        className={cn(
          'flex h-16 shrink-0 items-center gap-2 border-b border-border px-4',
          collapsed && 'justify-center px-2',
        )}
      >
        <Link
          to="/app"
          onClick={onNavigate}
          className="flex min-h-11 items-center gap-2 text-xl font-bold tracking-wide text-navy"
        >
          <img src="/favicon.svg" alt="" width={32} height={32} className="shrink-0" />
          <span className={cn(collapsed && 'sr-only')}>{t('common:appName')}</span>
        </Link>
      </div>
      <nav
        aria-label={t('nav.label')}
        className="flex flex-1 flex-col justify-between overflow-y-auto p-3"
      >
        <ul className="flex flex-col gap-1">
          {primaryNav.map((item) => (
            <NavEntry key={item.id} item={item} collapsed={collapsed} onNavigate={onNavigate} />
          ))}
        </ul>
        <ul className="mt-6 flex flex-col gap-1 border-t border-border pt-3">
          {secondaryNav.map((item) => (
            <NavEntry key={item.id} item={item} collapsed={collapsed} onNavigate={onNavigate} />
          ))}
        </ul>
      </nav>
      <div
        className={cn(
          'flex shrink-0 items-center gap-3 border-t border-border p-3',
          collapsed && 'flex-col',
        )}
      >
        <Link
          to="/app/settings"
          onClick={onNavigate}
          className={cn(
            'flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-md px-2 hover:bg-background',
            collapsed && 'justify-center px-0',
          )}
          aria-label={collapsed ? (user.displayName ?? user.email) : undefined}
        >
          <span
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-navy text-label text-on-primary"
          >
            {initials(user)}
          </span>
          {!collapsed && (
            <span className="min-w-0">
              {user.displayName && (
                <span className="block truncate text-label text-text">{user.displayName}</span>
              )}
              <span className="block truncate text-caption text-text-secondary">{user.email}</span>
            </span>
          )}
        </Link>
        {onToggleCollapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label={collapsed ? t('sidebar.expand') : t('sidebar.collapse')}
            aria-expanded={!collapsed}
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-md text-text-secondary hover:bg-background hover:text-navy"
          >
            {collapsed ? (
              <PanelLeftOpen aria-hidden="true" size={20} />
            ) : (
              <PanelLeftClose aria-hidden="true" size={20} />
            )}
          </button>
        )}
      </div>
    </div>
  );
}
