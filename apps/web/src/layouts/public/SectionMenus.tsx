import {
  ChevronDown,
  PanelsTopLeft,
  MonitorSmartphone,
  Droplet,
  CalendarDays,
  ChartNoAxesColumn,
  HeartHandshake,
  Mail,
  ShieldCheck,
  FileText,
} from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { cn } from '../../lib/cn.ts';
import { navSections } from './navigation.ts';
import { SectionLink } from './SectionLink.tsx';

const groups = {
  product: [
    ['overview', '/#product', PanelsTopLeft],
    ['devices', '/#devices', MonitorSmartphone],
  ],
  features: [
    ['glucose', '/#features', Droplet],
    ['daily', '/#daily', CalendarDays],
    ['insights', '/#insights', ChartNoAxesColumn],
  ],
  about: [
    ['commitments', '/#about', HeartHandshake],
    ['contact', 'mailto:support@dialog.cy', Mail],
    ['privacy', '/privacy', ShieldCheck],
    ['terms', '/terms', FileText],
  ],
} as const;

export function SectionMenus({
  currentSection,
  mobile = false,
  dark = false,
  onNavigate,
}: {
  currentSection: string;
  mobile?: boolean;
  dark?: boolean;
  onNavigate?: () => void;
}) {
  const { t } = useTranslation('landing');
  const [open, setOpen] = useState('');
  const root = useRef<HTMLUListElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen('');
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open]);
  function navigate() {
    setOpen('');
    onNavigate?.();
  }
  return (
    <ul
      ref={root}
      className={mobile ? 'divide-y divide-border' : 'flex gap-1'}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen('');
      }}
    >
      {navSections.map(({ section, labelKey }) => {
        const expanded = open === section;
        return (
          <li
            key={section}
            className="relative"
            onPointerEnter={(event) => {
              if (!mobile && event.pointerType === 'mouse') setOpen(section);
            }}
            onPointerLeave={(event) => {
              if (
                !mobile &&
                event.pointerType === 'mouse' &&
                !event.currentTarget.contains(document.activeElement)
              )
                setOpen('');
            }}
            onKeyDown={(event) => {
              if (expanded && event.key === 'Escape') {
                event.stopPropagation();
                setOpen('');
                event.currentTarget.querySelector('button')?.focus();
              }
            }}
          >
            <div
              className={cn(
                'flex items-center border-b-2 border-transparent transition-colors',
                dark ? 'text-white' : 'text-navy',
                expanded && (dark ? 'border-b-white/70' : 'border-b-teal'),
              )}
            >
              <SectionLink
                section={section}
                current={currentSection === section}
                onClick={navigate}
                className="inline-flex min-h-11 flex-1 items-center ps-3 text-sm font-semibold aria-[current=location]:underline underline-offset-4"
              >
                {t(labelKey)}
              </SectionLink>
              <button
                type="button"
                className="grid size-11 place-items-center rounded-lg"
                aria-expanded={expanded}
                aria-controls={expanded ? id + section : undefined}
                aria-label={t('menus.toggle', { section: t(labelKey) })}
                onClick={() => setOpen(expanded ? '' : section)}
              >
                <ChevronDown
                  aria-hidden="true"
                  size={14}
                  className={cn('motion-safe:transition-transform', expanded && 'rotate-180')}
                />
              </button>
            </div>
            {expanded && (
              <ul
                id={id + section}
                className={cn(
                  'rounded-2xl bg-surface p-2 text-navy',
                  mobile
                    ? 'mb-3 bg-background'
                    : 'absolute start-0 top-full z-50 w-64 border border-border/70 shadow-[0_16px_40px_-12px_rgb(22_50_79/0.28)]',
                )}
              >
                {groups[section].map(([key, to, Icon]) => {
                  const style =
                    'group flex min-h-12 items-center gap-3 rounded-xl px-2.5 text-sm font-medium transition-colors hover:bg-navy-subtle focus-visible:bg-navy-subtle';
                  const label = (
                    <>
                      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-navy-subtle text-teal-text group-hover:bg-surface">
                        <Icon size={16} strokeWidth={1.7} aria-hidden="true" />
                      </span>
                      {t(`menus.${key}`)}
                    </>
                  );
                  return (
                    <li key={key}>
                      {to.startsWith('mailto:') ? (
                        <a href={to} className={style} onClick={navigate}>
                          {label}
                        </a>
                      ) : (
                        <Link
                          to={to}
                          className={style}
                          onClick={() => {
                            navigate();
                            if (location.pathname === '/' && to.startsWith('/#'))
                              document.getElementById(to.slice(2))?.scrollIntoView();
                          }}
                        >
                          {label}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}
