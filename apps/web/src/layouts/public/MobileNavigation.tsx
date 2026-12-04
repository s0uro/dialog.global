import { Menu, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { cn } from '../../lib/cn.ts';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { LanguageSwitcher } from '../../components/LanguageSwitcher.tsx';
import { navSections, type PublicAction } from './navigation.ts';
import { SectionLink } from './SectionLink.tsx';

/**
 * Disclosure menu for screens below 1024 px: a button with aria-expanded controls a panel
 * under the header. Escape closes it and returns focus to the button; following a link closes it.
 */
export function MobileNavigation({
  actions,
  onDark = false,
}: {
  actions: PublicAction[];
  /** The header is transparent over the navy hero: use a light button. */
  onDark?: boolean;
}) {
  const { t } = useTranslation('landing');
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const button = useRef<HTMLButtonElement>(null);
  const location = useLocation();

  // Close when the route or hash changes (adjusting state during render, not in an effect).
  const route = location.pathname + location.hash;
  const [lastRoute, setLastRoute] = useState(route);
  if (route !== lastRoute) {
    setLastRoute(route);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const close = () => setOpen(false);

  return (
    <div className="lg:hidden">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          'inline-flex size-11 items-center justify-center rounded-full transition-colors',
          onDark ? 'text-white hover:bg-white/10' : 'text-navy hover:bg-navy-subtle',
        )}
      >
        {open ? <X aria-hidden="true" size={22} /> : <Menu aria-hidden="true" size={22} />}
        <span className="sr-only">{t(open ? 'nav.closeMenu' : 'nav.openMenu')}</span>
      </button>
      {open && (
        <div
          id={panelId}
          className="absolute inset-x-0 top-full border-b border-border bg-surface px-5 pt-2 pb-6 shadow-overlay sm:px-8"
        >
          <nav aria-label={t('nav.label')}>
            <ul className="divide-y divide-border">
              {navSections.map(({ section, labelKey }) => (
                <li key={section}>
                  <SectionLink
                    section={section}
                    onClick={close}
                    className="flex min-h-14 items-center text-h3 text-navy"
                  >
                    {t(labelKey)}
                  </SectionLink>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-4 flex flex-col gap-3">
            {actions.map((action) => (
              <Link
                key={action.to}
                to={action.to}
                onClick={close}
                className={
                  action.primary
                    ? 'inline-flex min-h-12 items-center justify-center rounded-full bg-navy font-semibold text-on-primary'
                    : 'inline-flex min-h-12 items-center justify-center rounded-full border border-border-strong font-semibold text-navy'
                }
              >
                {action.label}
              </Link>
            ))}
            <LanguageSwitcher />
          </div>
        </div>
      )}
    </div>
  );
}
