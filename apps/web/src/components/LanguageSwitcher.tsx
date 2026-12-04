import { useEffect, useRef } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '@glucotrack/shared-types';
import { resolveLanguage } from '@glucotrack/i18n';
import { useTranslation } from 'react-i18next';

function Flag({ greek }: { greek: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 60 36" className="h-4 w-7 rounded-[2px]">
      {greek ? (
        <>
          <rect width="60" height="36" fill="#1763ab" />
          <path d="M0 6h60M0 14h60M0 22h60M0 30h60" stroke="white" strokeWidth="4" />
          <path fill="#1763ab" d="M0 0h20v20H0z" />
          <path d="M10 0v20M0 10h20" stroke="white" strokeWidth="4" />
        </>
      ) : (
        <>
          <rect width="60" height="36" fill="#18356b" />
          <path d="m0 0 60 36m0-36L0 36" stroke="white" strokeWidth="7" />
          <path d="m0 0 30 18m0 0 30 18m0-36L30 18 0 36" stroke="#be1934" strokeWidth="2" />
          <path d="M30 0v36M0 18h60" stroke="white" strokeWidth="12" />
          <path d="M30 0v36M0 18h60" stroke="#be1934" strokeWidth="7" />
        </>
      )}
    </svg>
  );
}

export function LanguageSwitcher() {
  const { t, i18n } = useTranslation();
  const current = resolveLanguage(i18n.resolvedLanguage);
  const root = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const outside = (event: PointerEvent) => {
      if (root.current?.open && !root.current.contains(event.target as Node))
        root.current.open = false;
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, []);
  function close() {
    if (!root.current) return;
    root.current.open = false;
    root.current.querySelector('summary')?.focus();
  }
  return (
    <details
      ref={root}
      className="group/language relative w-fit"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && root.current?.open) {
          event.stopPropagation();
          close();
        }
      }}
      onBlur={(event) => {
        if (root.current && !event.currentTarget.contains(event.relatedTarget))
          root.current.open = false;
      }}
    >
      <summary
        aria-label={t('language.label')}
        title={t('language.label')}
        className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-md bg-transparent px-3 focus-visible:outline-2 focus-visible:outline-current [&::-webkit-details-marker]:hidden"
      >
        <Flag greek={current === 'el'} />
        <ChevronDown
          aria-hidden="true"
          size={14}
          className="motion-safe:transition-transform group-open/language:rotate-180"
        />
      </summary>
      <div className="absolute start-0 top-full z-50 mt-1 rounded-xl bg-navy p-1 text-white shadow-overlay">
        {SUPPORTED_LANGUAGES.map((language) => (
          <button
            type="button"
            key={language}
            lang={language}
            aria-label={t(`language.${language}`)}
            title={t(`language.${language}`)}
            aria-pressed={current === language}
            onClick={() => {
              void i18n.changeLanguage(language);
              close();
            }}
            className="flex min-h-11 w-16 items-center justify-between rounded-lg px-2 hover:bg-teal/30 focus-visible:bg-teal/30"
          >
            <Flag greek={language === 'el'} />
            {current === language && <Check size={14} aria-hidden="true" />}
          </button>
        ))}
      </div>
    </details>
  );
}
