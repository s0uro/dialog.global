import { Check, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../lib/cn.ts';
import { entryReading, formatHour } from './exampleData.ts';
import type { EntryDemoState } from './useEntryDemo.ts';

/**
 * The example "New reading" panel and the "Reading saved" confirmation shown during the hero
 * demo. Purely illustrative (inside an aria-hidden showcase): nothing is entered or stored.
 */
export function EntryPanel({ entry }: { entry: EntryDemoState }) {
  const { t } = useTranslation('landing');
  const open = entry.phase === 'open';
  return (
    <>
      <div
        className={cn(
          'absolute right-3 bottom-3 z-10 w-[min(17rem,calc(100%-1.5rem))] rounded-xl border border-border bg-surface p-4 shadow-overlay transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]',
          open ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0',
        )}
      >
        <p className="flex items-center gap-2 text-label text-navy">
          <span className="flex size-6 items-center justify-center rounded-full bg-navy text-white">
            <Plus size={14} />
          </span>
          {t('mockup.newReading')}
        </p>
        <div className="mt-3 flex items-center gap-2 rounded-lg border-2 border-clinical-blue px-3 py-2">
          <span className="numeric min-w-0 flex-1 text-h2 text-navy">
            {entry.typed}
            {open && entry.typed.length < 3 && (
              <span className="ml-0.5 inline-block h-5 w-0.5 animate-pulse bg-navy align-middle" />
            )}
          </span>
          <span className="text-caption text-text-secondary">mg/dL</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5 text-caption">
          <span
            className={cn(
              'rounded-full border px-2 py-0.5 transition-colors duration-300',
              entry.contextSelected
                ? 'border-navy bg-navy text-white'
                : 'border-border text-text-secondary',
            )}
          >
            {t('mockup.beforeDinner')}
          </span>
          <span className="rounded-full border border-border px-2 py-0.5 text-text-secondary">
            {formatHour(entryReading.hour)}
          </span>
          <span className="rounded-full border border-border px-2 py-0.5 text-text-secondary">
            {t('mockup.manual')}
          </span>
        </div>
        <span
          className={cn(
            'mt-3 flex min-h-9 items-center justify-center rounded-full bg-navy text-label text-white transition-transform duration-150',
            entry.pressing && 'scale-95 bg-navy-hover',
          )}
        >
          {t('mockup.save')}
        </span>
      </div>

      <div
        className={cn(
          'absolute right-3 bottom-3 sm:top-3 sm:bottom-auto z-10 inline-flex items-center gap-1.5 rounded-full bg-navy px-3 py-1.5 text-caption text-white shadow-overlay transition-[opacity,transform] duration-500',
          entry.toast
            ? 'translate-y-0 opacity-100'
            : 'pointer-events-none -translate-y-2 opacity-0',
        )}
      >
        <Check size={13} /> {t('mockup.saved')}
      </div>
    </>
  );
}
