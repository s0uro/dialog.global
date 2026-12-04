import { formatDateTime, formatNumber } from '@glucotrack/i18n';
import {
  MEASUREMENT_CONTEXTS,
  type GlucoseReading,
  type GlucoseStatistics,
  type GlucoseUnit,
  type MeasurementContext,
  type RangeStatus,
} from '@glucotrack/shared-types';
import { displayDecimals } from '@glucotrack/validation';
import { Pencil, Plus, SlidersHorizontal, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Alert,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  PageHeader,
  SelectField,
  Skeleton,
  Table,
  type Column,
} from '../../components/ui/index.ts';
import { GlucoseTrendChart } from './GlucoseTrendChart.tsx';
import {
  glucoseErrorMessage,
  useDeleteReading,
  usePreferences,
  useReadings,
  useStatistics,
} from './hooks.ts';
import { ReadingFormDialog } from './ReadingFormDialog.tsx';
import { TargetsDialog } from './TargetsDialog.tsx';
import { browserTimeZone, PERIOD_DAYS, periodStart, type PeriodDays } from './time.ts';

const PAGE_SIZE = 20;
/** The chart shows at most this many readings (the API's largest page). */
const CHART_LIMIT = 100;

const statusText: Record<RangeStatus, string> = {
  below: 'text-critical-text',
  inRange: 'text-teal-text',
  above: 'text-warning-text',
};

type EditorState = { mode: 'closed' } | { mode: 'add' } | { mode: 'edit'; reading: GlucoseReading };

export function GlucosePage() {
  const { t, i18n } = useTranslation(['glucose', 'common', 'shell']);
  const locale = i18n.resolvedLanguage ?? 'en';
  const timeZone = browserTimeZone();

  const [days, setDays] = useState<PeriodDays>(14);
  const [periodEnd, setPeriodEnd] = useState(() => new Date());
  const [context, setContext] = useState<MeasurementContext | ''>('');
  const [page, setPage] = useState(1);
  const [editor, setEditor] = useState<EditorState>({ mode: 'closed' });
  const [toDelete, setToDelete] = useState<GlucoseReading>();
  const [targetsOpen, setTargetsOpen] = useState(false);
  const [notice, setNotice] = useState('');

  const from = useMemo(() => periodStart(days, periodEnd), [days, periodEnd]);
  const preferences = usePreferences();
  const statistics = useStatistics({ from });
  const chartReadings = useReadings({ from, pageSize: CHART_LIMIT });
  const history = useReadings({ from, context: context || undefined, page, pageSize: PAGE_SIZE });
  const remove = useDeleteReading();

  const unit: GlucoseUnit = preferences.data?.glucoseUnit ?? 'mgPerDl';
  const decimals = displayDecimals(unit);
  const unitLabel = t(`units.${unit}`);
  const value = (v: number, u: GlucoseUnit = unit) =>
    t('value', { value: formatNumber(v, locale, displayDecimals(u)), unit: t(`units.${u}`) });
  const when = (iso: string) => formatDateTime(iso, locale, timeZone);

  const changePeriod = (next: PeriodDays) => {
    setDays(next);
    setPeriodEnd(new Date());
    setPage(1);
  };

  const confirmDelete = () => {
    if (!toDelete) return;
    remove.mutate(toDelete.id, {
      onSuccess: () => {
        setToDelete(undefined);
        setNotice(t('delete.deleted'));
      },
    });
  };

  const columns: Column<GlucoseReading>[] = [
    { key: 'when', header: t('history.when'), cell: (r) => when(r.measuredAtUtc) },
    {
      key: 'value',
      header: t('history.value'),
      numeric: true,
      cell: (r) => <span className="font-semibold">{value(r.displayValue, r.displayUnit)}</span>,
    },
    {
      key: 'status',
      header: t('history.status'),
      cell: (r) => (
        <span className={`font-medium ${statusText[r.rangeStatus]}`}>
          {t(`range.${r.rangeStatus}`)}
        </span>
      ),
    },
    { key: 'context', header: t('history.context'), cell: (r) => t(`contexts.${r.context}`) },
    {
      key: 'note',
      header: t('history.note'),
      cell: (r) => <span className="line-clamp-2 max-w-64 break-words">{r.note}</span>,
    },
    { key: 'source', header: t('history.source'), cell: (r) => t(`sources.${r.source}`) },
    {
      key: 'actions',
      header: <span className="sr-only">{t('history.actions')}</span>,
      cell: (r) => (
        <div className="flex justify-end gap-1">
          <Button
            variant="ghost"
            className="px-2"
            aria-label={t('history.edit', { when: when(r.measuredAtUtc) })}
            onClick={() => setEditor({ mode: 'edit', reading: r })}
          >
            <Pencil aria-hidden="true" size={18} />
          </Button>
          <Button
            variant="ghost"
            className="px-2 text-critical-text hover:bg-critical-surface"
            aria-label={t('history.delete', { when: when(r.measuredAtUtc) })}
            onClick={() => {
              remove.reset();
              setToDelete(r);
            }}
          >
            <Trash2 aria-hidden="true" size={18} />
          </Button>
        </div>
      ),
    },
  ];

  const totalPages = history.data ? Math.max(1, Math.ceil(history.data.totalCount / PAGE_SIZE)) : 1;
  const prefs = preferences.data;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t('shell:nav.glucose')}
        description={t('page.description')}
        actions={
          <>
            <Button variant="secondary" disabled={!prefs} onClick={() => setTargetsOpen(true)}>
              <SlidersHorizontal aria-hidden="true" size={18} />
              {t('page.targets')}
            </Button>
            <Button onClick={() => setEditor({ mode: 'add' })} disabled={!prefs}>
              <Plus aria-hidden="true" size={18} />
              {t('page.add')}
            </Button>
          </>
        }
      />

      <div role="status" aria-live="polite" className="empty:hidden">
        {notice && <Alert tone="success" title={notice} />}
      </div>

      {preferences.isError && (
        <ErrorState
          title={t('errors.load')}
          description={glucoseErrorMessage(t, preferences.error)}
          onRetry={() => void preferences.refetch()}
          retryLabel={t('common:actions.retry')}
        />
      )}
      {prefs &&
        (prefs.updatedAtUtc ? (
          <p className="text-body text-text-muted">
            {t('page.targetsSummary', {
              low: formatNumber(prefs.targetLow, locale, decimals),
              high: formatNumber(prefs.targetHigh, locale, decimals),
              unit: unitLabel,
            })}
          </p>
        ) : (
          <Alert
            tone="info"
            title={t('page.targetsNotSet')}
            action={
              <Button variant="secondary" onClick={() => setTargetsOpen(true)}>
                {t('page.targets')}
              </Button>
            }
          />
        ))}

      <div className="flex flex-wrap gap-4">
        <SelectField
          label={t('period.label')}
          className="w-56"
          value={String(days)}
          onChange={(e) => changePeriod(Number(e.target.value) as PeriodDays)}
          options={PERIOD_DAYS.map((d) => ({ value: String(d), label: t(`period.days${d}`) }))}
        />
      </div>

      <StatisticsCard
        query={statistics}
        format={(v) => formatNumber(v, locale, decimals)}
        percent={(v) => `${formatNumber(v, locale, 1)} %`}
        unitLabel={unitLabel}
      />

      <Card title={t('chart.title')}>
        {chartReadings.isPending || !prefs ? (
          <Skeleton className="h-56 w-full" />
        ) : chartReadings.isError ? (
          <ErrorState
            title={t('errors.load')}
            description={glucoseErrorMessage(t, chartReadings.error)}
            onRetry={() => void chartReadings.refetch()}
            retryLabel={t('common:actions.retry')}
          />
        ) : chartReadings.data.items.length === 0 ? (
          <p className="text-body text-text-secondary">{t('chart.empty')}</p>
        ) : (
          <>
            <GlucoseTrendChart
              readings={chartReadings.data.items}
              targetLow={prefs.targetLow}
              targetHigh={prefs.targetHigh}
              from={new Date(from)}
              to={new Date()}
              label={t('chart.description', {
                count: chartReadings.data.items.length,
                from: formatDateTime(from, locale, timeZone, { dateStyle: 'medium' }),
                to: formatDateTime(new Date(), locale, timeZone, { dateStyle: 'medium' }),
              })}
              formatTick={(d) =>
                formatDateTime(d, locale, timeZone, { day: 'numeric', month: 'short' })
              }
              formatValue={(v) => formatNumber(v, locale, decimals)}
            />
            <ChartLegend />
            {chartReadings.data.totalCount > chartReadings.data.items.length && (
              <p className="mt-2 text-body-sm text-text-secondary">
                {t('chart.truncated', {
                  shown: chartReadings.data.items.length,
                  total: chartReadings.data.totalCount,
                })}
              </p>
            )}
          </>
        )}
      </Card>

      <section aria-labelledby="glucose-history" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="glucose-history" className="text-h2 text-navy">
            {t('history.title')}
          </h2>
          <SelectField
            label={t('history.filterContext')}
            className="w-56"
            value={context}
            onChange={(e) => {
              setContext(e.target.value as MeasurementContext | '');
              setPage(1);
            }}
            options={[
              { value: '', label: t('history.allContexts') },
              ...MEASUREMENT_CONTEXTS.map((c) => ({ value: c, label: t(`contexts.${c}`) })),
            ]}
          />
        </div>
        {history.isPending ? (
          <Skeleton className="h-40 w-full" />
        ) : history.isError ? (
          <ErrorState
            title={t('errors.load')}
            description={glucoseErrorMessage(t, history.error)}
            onRetry={() => void history.refetch()}
            retryLabel={t('common:actions.retry')}
          />
        ) : (
          <>
            <Table
              caption={t('history.caption')}
              columns={columns}
              rows={history.data.items}
              rowKey={(r) => r.id}
              empty={
                context ? (
                  <EmptyState title={t('history.emptyFiltered')} />
                ) : (
                  <EmptyState
                    title={t('history.emptyTitle')}
                    description={t('history.emptyBody')}
                    action={
                      prefs && (
                        <Button onClick={() => setEditor({ mode: 'add' })}>
                          <Plus aria-hidden="true" size={18} />
                          {t('page.add')}
                        </Button>
                      )
                    }
                  />
                )
              }
            />
            {totalPages > 1 && (
              <nav
                aria-label={t('history.title')}
                className="flex items-center justify-between gap-4"
              >
                <Button variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                  {t('history.previous')}
                </Button>
                <span className="text-body-sm text-text-muted">
                  {t('history.pageOf', { page, pages: totalPages })}
                </span>
                <Button
                  variant="secondary"
                  disabled={page >= totalPages}
                  onClick={() => setPage(page + 1)}
                >
                  {t('history.next')}
                </Button>
              </nav>
            )}
          </>
        )}
      </section>

      {prefs && (
        <ReadingFormDialog
          open={editor.mode !== 'closed'}
          reading={editor.mode === 'edit' ? editor.reading : undefined}
          defaultUnit={prefs.glucoseUnit}
          onClose={() => setEditor({ mode: 'closed' })}
          onSaved={() => {
            setEditor({ mode: 'closed' });
            setNotice(t('form.saved'));
          }}
        />
      )}
      {prefs && (
        <TargetsDialog
          open={targetsOpen}
          preferences={prefs}
          onClose={() => setTargetsOpen(false)}
          onSaved={() => setTargetsOpen(false)}
        />
      )}
      <ConfirmDialog
        open={toDelete !== undefined}
        title={t('delete.title')}
        tone="danger"
        confirmLabel={t('delete.confirm')}
        pending={remove.isPending}
        onCancel={() => setToDelete(undefined)}
        onConfirm={confirmDelete}
      >
        {toDelete && (
          <div className="flex flex-col gap-3">
            {remove.isError && (
              <Alert tone="critical" title={glucoseErrorMessage(t, remove.error)} />
            )}
            <p>
              {t('delete.body', {
                when: when(toDelete.measuredAtUtc),
                value: value(toDelete.displayValue, toDelete.displayUnit),
              })}
            </p>
          </div>
        )}
      </ConfirmDialog>
    </div>
  );
}

function ChartLegend() {
  const { t } = useTranslation('glucose');
  const items: { status: RangeStatus; symbol: string }[] = [
    { status: 'inRange', symbol: '●' },
    { status: 'above', symbol: '▲' },
    { status: 'below', symbol: '▼' },
  ];
  return (
    <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-body-sm text-text-secondary">
      <li className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="inline-block h-3 w-5 rounded-sm bg-success-surface ring-1 ring-teal"
        />
        {t('chart.target')}
      </li>
      {items.map((item) => (
        <li key={item.status} className="flex items-center gap-2">
          <span aria-hidden="true" className={statusText[item.status]}>
            {item.symbol}
          </span>
          {t(`range.${item.status}`)}
        </li>
      ))}
    </ul>
  );
}

interface StatisticsCardProps {
  query: ReturnType<typeof useStatistics>;
  format: (value: number) => string;
  percent: (value: number) => string;
  unitLabel: string;
}

function StatisticsCard({ query, format, percent, unitLabel }: StatisticsCardProps) {
  const { t } = useTranslation(['glucose', 'common']);
  if (query.isPending) {
    return (
      <Card title={t('stats.title')}>
        <Skeleton className="h-24 w-full" />
      </Card>
    );
  }
  if (query.isError) {
    return (
      <ErrorState
        title={t('errors.load')}
        description={glucoseErrorMessage(t, query.error)}
        onRetry={() => void query.refetch()}
        retryLabel={t('common:actions.retry')}
      />
    );
  }
  const s: GlucoseStatistics = query.data;
  if (!s.sufficientData) {
    return (
      <Card title={t('stats.title')}>
        <p className="text-body text-text-secondary">
          {t('stats.insufficient', { minimum: s.minimumReadings, count: s.readingCount })}
        </p>
      </Card>
    );
  }
  const tiles: { label: string; value: string }[] = [
    { label: t('stats.average'), value: `${format(s.average!)} ${unitLabel}` },
    { label: t('stats.lowest'), value: `${format(s.minimum!)} ${unitLabel}` },
    { label: t('stats.highest'), value: `${format(s.maximum!)} ${unitLabel}` },
    { label: t('stats.readings'), value: String(s.readingCount) },
    { label: t('stats.inRange'), value: percent(s.percentInRange!) },
    { label: t('stats.belowRange'), value: percent(s.percentBelowRange!) },
    { label: t('stats.aboveRange'), value: percent(s.percentAboveRange!) },
  ];
  return (
    <Card title={t('stats.title')}>
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7">
        {tiles.map((tile) => (
          <div key={tile.label} className="flex flex-col gap-1">
            <dt className="text-body-sm text-text-secondary">{tile.label}</dt>
            <dd className="numeric text-lg font-semibold text-navy">{tile.value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-body-sm text-text-secondary">{t('stats.note')}</p>
    </Card>
  );
}
