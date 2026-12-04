import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { LanguageSwitcher } from '../../components/LanguageSwitcher.tsx';
import { cn } from '../../lib/cn.ts';
import { MobileNavigation } from './MobileNavigation.tsx';
import { navSections, type PublicAction } from './navigation.ts';
import { SectionLink } from './SectionLink.tsx';

/**
 * Minimal public navigation. On the homepage it is transparent, with white text, over the navy hero and becomes a
 * solid, blurred bar once the page scrolls (a 1 px sentinel watched by IntersectionObserver,
 * no scroll listener). Elsewhere it is always solid.
 */
export function PublicHeader({ actions }: { actions: PublicAction[] }) {
  const { t } = useTranslation(['landing', 'common']);
  const { pathname } = useLocation();
  const sentinel = useRef<HTMLDivElement>(null);
  const [atTop, setAtTop] = useState(true);

  useEffect(() => {
    const element = sentinel.current;
    if (!element || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setAtTop(entry?.isIntersecting ?? true));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const transparent = pathname === '/' && atTop;

  return (
    <>
      <div ref={sentinel} aria-hidden="true" className="absolute top-0 h-px w-px" />
      <header
        className={cn(
          'sticky top-0 z-40 border-b transition-[background-color,border-color,backdrop-filter] duration-500',
          transparent
            ? 'border-transparent bg-transparent'
            : 'border-border bg-surface/85 backdrop-blur-md',
        )}
      >
        <div className="relative mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link
            to="/"
            className={cn(
              'flex min-h-11 min-w-0 items-center gap-2.5 text-xl font-bold tracking-tight transition-colors duration-500',
              transparent ? 'text-white' : 'text-navy',
            )}
          >
            <img src="/favicon.svg" alt="" width={30} height={30} className="shrink-0" />
            <span className="truncate">{t('common:appName')}</span>
          </Link>

          <nav aria-label={t('nav.label')} className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {navSections.map(({ section, labelKey }) => (
                <li key={section}>
                  <SectionLink
                    section={section}
                    className={cn(
                      'relative inline-flex min-h-11 items-center px-4 text-label transition-colors duration-300 after:absolute after:inset-x-4 after:bottom-2 after:h-px after:origin-left after:scale-x-0 after:transition-transform after:duration-300 hover:after:scale-x-100',
                      transparent
                        ? 'text-white/80 after:bg-white hover:text-white'
                        : 'text-text after:bg-navy hover:text-navy',
                    )}
                  >
                    {t(labelKey)}
                  </SectionLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <div className="hidden lg:block">
              <LanguageSwitcher />
            </div>
            {actions.map((action) => (
              <Link
                key={action.to}
                to={action.to}
                className={cn(
                  'hidden min-h-11 items-center rounded-full font-semibold whitespace-nowrap transition-colors duration-300 lg:inline-flex',
                  action.primary
                    ? transparent
                      ? 'bg-white px-5 text-navy hover:bg-white/90'
                      : 'bg-navy px-5 text-on-primary hover:bg-navy-hover'
                    : transparent
                      ? 'px-4 text-white hover:bg-white/10'
                      : 'px-4 text-navy hover:bg-navy-subtle',
                )}
              >
                {action.label}
              </Link>
            ))}
            <MobileNavigation actions={actions} onDark={transparent} />
          </div>
        </div>
      </header>
    </>
  );
}
