import { ArrowUp, Database, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ExampleBadge } from './ExampleBadge.tsx';

/**
 * Example conversation with the PLANNED assistant. Decorative and labelled as example data;
 * the answer only restates recorded readings and shows which records it used.
 */
export function AssistantMockup() {
  const { t } = useTranslation('landing');
  return (
    <div className="w-full max-w-lg rounded-3xl bg-surface p-5 text-text shadow-[0_40px_80px_-24px_rgb(0_0_0/0.45)] sm:p-6">
      <div className="flex items-center justify-between gap-2 border-b border-border pb-4">
        <p className="flex items-center gap-2 text-label text-navy">
          <span className="flex size-8 items-center justify-center rounded-full bg-navy-subtle">
            <Sparkles size={16} />
          </span>
          {t('insights.chat.assistant')}
        </p>
        <ExampleBadge />
      </div>
      <div aria-hidden="true" className="space-y-4 pt-5">
        <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-navy px-4 py-3 text-body-sm text-white">
          {t('insights.chat.question')}
        </p>
        <div className="max-w-[92%] space-y-3 rounded-2xl rounded-bl-md bg-background px-4 py-3">
          <p className="text-body-sm">{t('insights.chat.answer')}</p>
          <p className="flex items-start gap-1.5 border-t border-border pt-2 text-caption text-text-muted">
            <Database size={13} className="mt-0.5 shrink-0" />
            {t('insights.chat.source')}
          </p>
        </div>
        <p className="inline-flex rounded-full border border-border px-3 py-1.5 text-caption text-navy">
          {t('insights.chat.suggestion')}
        </p>
        <div className="flex items-center gap-2 rounded-full border border-border py-1.5 pl-4 pr-1.5">
          <span className="flex-1 truncate text-body-sm text-text-muted">
            {t('insights.chat.input')}
          </span>
          <span className="flex size-8 items-center justify-center rounded-full bg-navy text-white">
            <ArrowUp size={16} />
          </span>
        </div>
      </div>
    </div>
  );
}
