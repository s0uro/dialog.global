# Handoff 01 — Dashboard (home screen) for the DIALOG web app

You are the frontend developer for DIALOG, a diabetes self-management web app (React 19,
TypeScript, Vite, Tailwind, TanStack Query, react-router 7, react-i18next). The backend
already exists. Build the **dashboard** that replaces the current Overview page at `/app`.

## What the screen must show (from one request: `api.dashboard.get()`)

1. Greeting with the user's name (keep the existing greeting and the 2-step-verification alert).
2. **Latest reading**: value + unit, time ("today 08:15"), status in words
   (Below / In / Above your range) — never colour alone. If none: empty state with a link
   to `/app/glucose`.
3. **Today**: number of readings; average, min, max only when `sufficientData` is true,
   otherwise the text "Add at least {minimum} readings… So far: {count}".
4. **Last 14 days**: share of readings below / in / above range (say "of readings", not
   "of time"), only when `sufficientData`.
5. **Today's nutrition**: meals count and carbohydrates (g); protein/fat/kcal only if present.
6. Quick links: "Add reading" (`/app/glucose`), "Settings" (`/app/settings`).
7. Loading state (`LoadingState`), error state (`ErrorState` with retry). Keep the existing
   module list section below the dashboard.

## Strict rules

- No medical advice, no insulin or treatment suggestions, no "good/bad" judgements.
- Never show sample data as the user's. All text through i18n, **English and Greek**.
- Accessible: real headings, status in text, links ≥ 44 px tall, no colour-only meaning.
- Use only the existing components and Tailwind classes shown below. No new dependencies.
- No health data in URLs, `console.log` or analytics.

## Deliver back (full file contents, each in its own code block)

1. `apps/web/src/features/overview/useDashboard.ts`
2. `apps/web/src/features/overview/OverviewPage.tsx` (full new version)
3. New keys for `packages/i18n/locales/en/shell.json` and `el/shell.json` under
   `"overview"` → `"dashboard": { ... }` (JSON only, both languages, same keys)
4. `apps/web/src/features/overview/overview.test.tsx` (vitest + Testing Library, using the
   test helpers below): data shown, empty state, insufficient data, error state, Greek, axe.

---

## API types (from `@glucotrack/shared-types`)

```ts
export const GLUCOSE_UNITS = ['mgPerDl', 'mmolPerL'] as const;
export type GlucoseUnit = (typeof GLUCOSE_UNITS)[number];
export const MEASUREMENT_CONTEXTS = [
  'unspecified',
  'fasting',
  'beforeMeal',
  'afterMeal',
  'bedtime',
  'night',
  'exercise',
  'other',
] as const;
export type MeasurementContext = (typeof MEASUREMENT_CONTEXTS)[number];

export const RANGE_STATUSES = ['below', 'inRange', 'above'] as const;
/** A reading compared with the user's own target range. Not a clinical judgement. */
export type RangeStatus = (typeof RANGE_STATUSES)[number];
export interface GlucoseReading {
  id: string;
  value: number;
  unit: GlucoseUnit;
  displayValue: number;
  displayUnit: GlucoseUnit;
  rangeStatus: RangeStatus;
  measuredAtUtc: string;
  source: MeasurementSource;
  context: MeasurementContext;
  note?: string;
  createdAtUtc: string;
  updatedAtUtc?: string;
}
export interface GlucoseStatistics {
  fromUtc: string;
  toUtc: string;
  unit: GlucoseUnit;
  targetLow: number;
  targetHigh: number;
  readingCount: number;
  minimumReadings: number;
  sufficientData: boolean;
  average?: number;
  minimum?: number;
  maximum?: number;
  standardDeviation?: number;
  /** Shares of readings (not of time). */
  percentBelowRange?: number;
  percentInRange?: number;
  percentAboveRange?: number;
}
export interface DailyNutrition {
  date: string;
  timeZone: string;
  mealCount: number;
  carbohydratesGrams: number;
  proteinGrams?: number;
  fatGrams?: number;
  energyKcal?: number;
}
export interface Dashboard {
  unit: GlucoseUnit;
  targetLow: number;
  targetHigh: number;
  timeZone: string;
  today: string;
  latestReading?: GlucoseReading;
  todayStatistics: GlucoseStatistics;
  last14DaysStatistics: GlucoseStatistics;
  todayNutrition: DailyNutrition;
}
```

API client (already implemented): `import { api } from '../../lib/api.ts'` →
`api.dashboard.get(signal?: AbortSignal): Promise<Dashboard>`. Errors: `ApiError`, `NetworkError`
from `@glucotrack/api-client`. Invalidate key: the glucose screen already invalidates
`['dashboard']`, so use `queryKey: ['dashboard']`.

## Existing pattern for a query hook (`features/glucose/hooks.ts`)

```ts
export function usePreferences() {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: preferencesKey,
    queryFn: async ({ signal }) => {
      try {
        return await api.preferences.get(signal);
      } catch (error) {
        handleSessionError(queryClient, error);
        throw error;
      }
    },
  });
}
```

(`handleSessionError` is imported from `'../auth/session.ts'`, `useQueryClient`/`useQuery` from
`@tanstack/react-query`.)

## Formatting helpers (`@glucotrack/i18n`)

```ts
export function formatNumber(value: number, locale: string, decimals = 0): string {
export function formatGlucose(
export function formatDateTime(
// formatGlucose(value, recordedUnit, displayUnit, locale) e.g. "5,6" in Greek
// formatDateTime(utc, locale, timeZone, Intl.DateTimeFormatOptions)
// locale = i18n.resolvedLanguage ?? 'en'; timeZone = dashboard.timeZone
```

Existing translations you may reuse: `glucose:range.below|inRange|above`,
`glucose:units.mgPerDl|mmolPerL` (check names in your keys), `common:actions.retry`,
`common:states.error`.

## UI components (`../../components/ui/index.ts`)

```ts
Card({ title?, headingLevel?: 2|3, className?, children })
PageHeader({ title, description?, eyebrow?, actions? })
EmptyState({ title, description?, action? })
ErrorState({ title, description?, onRetry?, retryLabel? })
LoadingState({ label, lines? }); Skeleton({ className? })
Badge({ tone?: 'success'|'info'|'neutral', children })
Alert({ tone, title, action?, children })
```

Tailwind tokens in use: `text-navy`, `text-text-secondary`, `text-text-muted`,
`text-clinical-blue-text`, `text-teal-text`, `text-warning-text`, `bg-surface`, `bg-background`,
`bg-navy-subtle`, `bg-success-surface`, `bg-info-surface`, `bg-warning-surface`,
`bg-critical-surface`, `border-border`, `shadow-card`, `text-h2`, `text-h3`, `text-body`,
`text-body-sm`, `text-label`, `rounded-lg`, `min-h-11`. Breakpoints `sm`, `lg`, `xl`.

## Current page (replace it, keep greeting, alert and module list)

```tsx
import { formatDateTime } from '@glucotrack/i18n';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { moduleNav } from '../../components/shell/navigation.ts';
import { Alert, Card, PageHeader } from '../../components/ui/index.ts';
import { useCurrentUser } from '../auth/session.ts';
import { AvailabilityBadge } from '../modules/AvailabilityBadge.tsx';

export function OverviewPage() {
  const { t, i18n } = useTranslation(['shell', 'account']);
  const { data: user } = useCurrentUser();
  if (!user) return null;

  const today = formatDateTime(
    new Date(),
    i18n.resolvedLanguage ?? 'en',
    Intl.DateTimeFormat().resolvedOptions().timeZone,
    {
      dateStyle: 'full',
    },
  );

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow={today}
        title={
          user.displayName
            ? t('overview.greeting', { name: user.displayName })
            : t('overview.greetingNoName')
        }
        description={t('overview.context')}
      />

      {!user.twoFactorEnabled && (
        <Alert
          tone="info"
          title={t('account:home.securityTitle')}
          action={
            <Link
              to="/app/settings#security"
              className="inline-flex min-h-11 items-center gap-2 rounded-md bg-navy px-4 font-semibold text-on-primary hover:bg-navy-hover"
            >
              <ShieldCheck aria-hidden="true" size={18} />
              {t('account:home.securityAction')}
            </Link>
          }
        >
          {t('account:home.securityBody')}
        </Alert>
      )}

      <section aria-labelledby="modules-heading" className="flex flex-col gap-4">
        <div>
          <h2 id="modules-heading" className="text-h2 text-navy">
            {t('overview.modulesTitle')}
          </h2>
          <p className="mt-1 max-w-prose text-body-sm text-text-muted">
            {t('overview.modulesBody')}
          </p>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {moduleNav.map((item) => {
            const Icon = item.icon;
            const name = t(`nav.${item.id}`);
            return (
              <li key={item.id}>
                <Link
                  to={item.to}
                  className="group flex h-full flex-col gap-3 rounded-lg border border-border bg-surface p-5 shadow-card transition-colors hover:border-border-strong"
                >
                  <span className="flex items-start justify-between gap-3">
                    <span
                      aria-hidden="true"
                      className="flex size-10 items-center justify-center rounded-md bg-navy-subtle text-navy"
                    >
                      <Icon size={20} />
                    </span>
                    <AvailabilityBadge availability={item.availability} />
                  </span>
                  <span className="text-h3 text-navy">{name}</span>
                  <span className="flex-1 text-body-sm text-text-secondary">
                    {t(`modules.${item.id}.description`)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-label text-clinical-blue-text group-hover:underline">
                    {t('overview.open', { module: name })}
                    <ArrowRight aria-hidden="true" size={16} />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <Card title={t('overview.accountTitle')}>
        <p className="text-body text-text-secondary">{t('overview.accountBody')}</p>
        <Link
          to="/app/settings"
          className="mt-3 inline-flex min-h-11 items-center gap-1 text-label text-clinical-blue-text underline"
        >
          {t('overview.accountAction')}
        </Link>
      </Card>
    </div>
  );
}
```

## Test helpers

```ts
export const json = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: body === undefined ? {} : { 'Content-Type': 'application/problem+json' },
  });

export const problem = (status: number, code: string) => json(status, { status, code });

/**
 * Replaces global fetch with route handlers keyed by "METHOD /path" (path after /api/v1,
 * query string included). A key without a query string matches any query for that path.
 * Unhandled requests fail the test loudly.
 */
export function mockApi(handlers: Record<string, Handler>) {
  const calls: { key: string; body: unknown }[] = [];
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = new URL(String(input), 'http://localhost');
    const key = `${init.method ?? 'GET'} ${url.pathname.replace('/api/v1', '')}${url.search}`;
    const body = typeof init.body === 'string' ? (JSON.parse(init.body) as unknown) : undefined;
    calls.push({ key, body });
    const handler =
      handlers[key] ?? handlers[`${init.method ?? 'GET'} ${url.pathname.replace('/api/v1', '')}`];
    if (!handler) {
      throw new Error(`Unhandled request: ${key}`);
    }
    return handler(body, init, url);
  });
  vi.stubGlobal('fetch', fetchMock);
  return { calls, fetchMock };
}

export const signedInUser = {
// signedInUser: a CurrentUser fixture; the signed-in check calls "GET /users/me".
// renderRoute(path, { language: 'en' | 'el' }) renders the real app routes.
// axeViolations(container) from '../../test/axe.ts' returns [] when accessible.
```

Example from the glucose tests:

```tsx
it('shows an honest empty state with no sample data', async () => {
  setup();
  renderRoute('/app/glucose');
  expect(await screen.findByRole('heading', { level: 1, name: 'Glucose' })).toBeInTheDocument();
  expect(await screen.findByText('No readings yet')).toBeInTheDocument();
  expect(screen.getByText('No readings in this period yet.')).toBeInTheDocument();
  expect(screen.getByText(/Add at least 5 readings in this period/)).toBeInTheDocument();
  expect(screen.getByText('Your target range: 70–180 mg/dL')).toBeInTheDocument();
});
```
