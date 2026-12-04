import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../test/axe.ts';
import { json, mockApi, problem, signedInUser } from '../../test/mockApi.ts';
import { renderRoute } from '../../test/render.tsx';
import { fromLocalInputValue, parseDecimal, toLocalInputValue } from './time.ts';

afterEach(() => vi.unstubAllGlobals());

const preferences = {
  glucoseUnit: 'mgPerDl',
  targetLow: 70,
  targetHigh: 180,
  targetLowMgPerDl: 70,
  targetHighMgPerDl: 180,
  timeZone: 'Europe/Athens',
  updatedAtUtc: '2026-12-01T10:00:00Z',
};

const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();

const reading = (id: string, value: number, status: string, m: number, extra = {}) => ({
  id,
  value,
  unit: 'mgPerDl',
  displayValue: value,
  displayUnit: 'mgPerDl',
  rangeStatus: status,
  measuredAtUtc: minutesAgo(m),
  source: 'manual',
  context: 'fasting',
  createdAtUtc: minutesAgo(m),
  ...extra,
});

const insufficient = {
  fromUtc: minutesAgo(20_000),
  toUtc: minutesAgo(0),
  unit: 'mgPerDl',
  targetLow: 70,
  targetHigh: 180,
  readingCount: 2,
  minimumReadings: 5,
  sufficientData: false,
};

const paged = (items: unknown[]) => ({ items, page: 1, pageSize: 20, totalCount: items.length });

function setup(
  items: unknown[] = [],
  overrides: Record<string, Parameters<typeof mockApi>[0][string]> = {},
) {
  return mockApi({
    'GET /users/me': () => json(200, signedInUser),
    'GET /users/me/preferences': () => json(200, preferences),
    'GET /glucose-readings': () => json(200, paged(items)),
    'GET /glucose-readings/statistics': () => json(200, insufficient),
    ...overrides,
  });
}

describe('glucose page', () => {
  it('shows an honest empty state with no sample data', async () => {
    setup();
    renderRoute('/app/glucose');
    expect(await screen.findByRole('heading', { level: 1, name: 'Glucose' })).toBeInTheDocument();
    expect(await screen.findByText('No readings yet')).toBeInTheDocument();
    expect(screen.getByText('No readings in this period yet.')).toBeInTheDocument();
    expect(screen.getByText(/Add at least 5 readings in this period/)).toBeInTheDocument();
    expect(screen.getByText('Your target range: 70–180 mg/dL')).toBeInTheDocument();
  });

  it('lists readings with their status in words and a chart summary', async () => {
    setup([
      reading('r1', 250, 'above', 30, { note: 'pizza' }),
      reading('r2', 60, 'below', 90, { context: 'night' }),
    ]);
    renderRoute('/app/glucose');
    const table = await screen.findByRole('table', { name: 'Glucose readings' });
    expect(within(table).getByText('250 mg/dL')).toBeInTheDocument();
    expect(within(table).getByText('Above your range')).toBeInTheDocument();
    expect(within(table).getByText('Below your range')).toBeInTheDocument();
    expect(within(table).getByText('pizza')).toBeInTheDocument();
    expect(within(table).getByText('During the night')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /2 readings from/ })).toBeInTheDocument();
  });

  it('shows the summary only with enough readings, as shares of readings', async () => {
    setup([reading('r1', 120, 'inRange', 10)], {
      'GET /glucose-readings/statistics': () =>
        json(200, {
          ...insufficient,
          readingCount: 6,
          sufficientData: true,
          average: 131,
          minimum: 62,
          maximum: 240,
          standardDeviation: 55,
          percentBelowRange: 16.7,
          percentInRange: 66.7,
          percentAboveRange: 16.7,
        }),
    });
    renderRoute('/app/glucose');
    expect(await screen.findByText('131 mg/dL')).toBeInTheDocument();
    const summary = screen.getByRole('region', { name: 'Summary' });
    expect(within(summary).getByText('66.7 %')).toBeInTheDocument();
    expect(within(summary).getByText(/not of time/)).toBeInTheDocument();
    expect(within(summary).queryByText(/A1c|GMI/)).not.toBeInTheDocument();
  });

  it('adds a reading, accepting a decimal comma, and confirms it', async () => {
    const { calls } = setup([], {
      'POST /glucose-readings': (body) =>
        json(201, reading('new', 5.6, 'inRange', 0, body as object)),
    });
    renderRoute('/app/glucose');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Add reading' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add a glucose reading' });
    await user.selectOptions(within(dialog).getByLabelText('Unit'), 'mmolPerL');
    await user.type(within(dialog).getByLabelText(/Value/), '5,6');
    await user.selectOptions(within(dialog).getByLabelText('Context'), 'beforeMeal');
    await user.type(within(dialog).getByLabelText('Note (optional)'), '  after walk ');
    expect(within(dialog).getByText(/does not calculate insulin doses/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Save reading' }));

    expect(await screen.findByText('Reading saved.')).toBeInTheDocument();
    const post = calls.find((c) => c.key === 'POST /glucose-readings');
    expect(post?.body).toMatchObject({
      value: 5.6,
      unit: 'mmolPerL',
      context: 'beforeMeal',
      note: 'after walk',
    });
    const sent = post?.body as { measuredAt: string };
    expect(Math.abs(Date.parse(sent.measuredAt) - Date.now())).toBeLessThan(120_000);
    expect(screen.queryByRole('dialog', { name: 'Add a glucose reading' })).not.toBeInTheDocument();
  });

  it('validates the value and time before sending anything', async () => {
    const { calls } = setup();
    renderRoute('/app/glucose');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Add reading' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add a glucose reading' });
    await user.type(within(dialog).getByLabelText(/Value/), '5');
    const time = within(dialog).getByLabelText(/Date and time/);
    await user.clear(time);
    await user.type(time, toLocalInputValue(new Date(Date.now() + 3 * 3600_000)));
    await user.click(within(dialog).getByRole('button', { name: 'Save reading' }));

    expect(
      await within(dialog).findByText('Enter a value between 10 and 1,000 mg/dL.'),
    ).toBeInTheDocument();
    expect(within(dialog).getByText("The time can't be in the future.")).toBeInTheDocument();
    expect(calls.some((c) => c.key.startsWith('POST'))).toBe(false);
  });

  it('shows the server error code as a translated message', async () => {
    setup([], {
      'POST /glucose-readings': () => problem(422, 'glucose.measured_in_future'),
    });
    renderRoute('/app/glucose');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Add reading' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add a glucose reading' });
    await user.type(within(dialog).getByLabelText(/Value/), '110');
    await user.click(within(dialog).getByRole('button', { name: 'Save reading' }));
    expect(await within(dialog).findByText("The time can't be in the future.")).toBeInTheDocument();
  });

  it('edits a reading with its recorded values filled in', async () => {
    const { calls } = setup([reading('r1', 140, 'inRange', 30, { note: 'old' })], {
      'PUT /glucose-readings/r1': (body) =>
        json(200, reading('r1', 150, 'inRange', 30, body as object)),
    });
    renderRoute('/app/glucose');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: /Edit reading from/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit glucose reading' });
    const value = within(dialog).getByLabelText(/Value/);
    expect(value).toHaveValue('140');
    await user.clear(value);
    await user.type(value, '150');
    await user.click(within(dialog).getByRole('button', { name: 'Save reading' }));
    await screen.findByText('Reading saved.');
    expect(calls.find((c) => c.key === 'PUT /glucose-readings/r1')?.body).toMatchObject({
      value: 150,
      note: 'old',
      context: 'fasting',
    });
  });

  it('deletes a reading only after confirmation', async () => {
    const { calls } = setup([reading('r1', 140, 'inRange', 30)], {
      'DELETE /glucose-readings/r1': () => json(204),
    });
    renderRoute('/app/glucose');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: /Delete reading from/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Delete this reading?' });
    expect(within(dialog).getByText(/140 mg\/dL/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(calls.some((c) => c.key.startsWith('DELETE'))).toBe(false);

    await user.click(screen.getByRole('button', { name: /Delete reading from/ }));
    await user.click(
      within(await screen.findByRole('dialog', { name: 'Delete this reading?' })).getByRole(
        'button',
        { name: 'Delete reading' },
      ),
    );
    expect(await screen.findByText('Reading deleted.')).toBeInTheDocument();
    expect(calls.some((c) => c.key === 'DELETE /glucose-readings/r1')).toBe(true);
  });

  it('filters the history by context', async () => {
    const { calls } = setup([reading('r1', 140, 'inRange', 30)]);
    renderRoute('/app/glucose');
    const user = userEvent.setup();
    await screen.findByRole('table', { name: 'Glucose readings' });
    await user.selectOptions(screen.getByLabelText('Context'), 'afterMeal');
    await waitFor(() => expect(calls.some((c) => c.key.includes('context=afterMeal'))).toBe(true));
  });

  it('suggests setting a target range until preferences are saved, and saves them', async () => {
    const { calls } = setup([], {
      'GET /users/me/preferences': () =>
        json(200, { ...preferences, timeZone: 'UTC', updatedAtUtc: undefined }),
      'PUT /users/me/preferences': (body) =>
        json(200, { ...preferences, ...(body as object), updatedAtUtc: '2026-12-04T10:00:00Z' }),
    });
    renderRoute('/app/glucose');
    const user = userEvent.setup();
    expect(await screen.findByText(/You are using the default range/)).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: 'Unit and target range' })[0]!);
    const dialog = await screen.findByRole('dialog', { name: 'Unit and target range' });
    await user.selectOptions(within(dialog).getByLabelText('Display unit'), 'mmolPerL');
    expect(within(dialog).getByLabelText(/Lower limit/)).toHaveValue('3.9');
    expect(within(dialog).getByLabelText(/Upper limit/)).toHaveValue('10');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Unit and target range' }),
      ).not.toBeInTheDocument(),
    );
    expect(calls.find((c) => c.key === 'PUT /users/me/preferences')?.body).toMatchObject({
      glucoseUnit: 'mmolPerL',
      targetLow: 3.9,
      targetHigh: 10,
    });
  });

  it('explains a failed load and offers a retry', async () => {
    setup([], { 'GET /glucose-readings': () => json(500, { status: 500 }) });
    renderRoute('/app/glucose');
    expect(
      (await screen.findAllByText('Your readings could not be loaded.')).length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: 'Try again' }).length).toBeGreaterThan(0);
  });

  for (const language of ['en', 'el']) {
    it(`has no axe violations with readings (${language})`, async () => {
      setup([reading('r1', 250, 'above', 30), reading('r2', 100, 'inRange', 60)]);
      const { container } = renderRoute('/app/glucose', { language });
      await screen.findByRole('table');
      expect(await axeViolations(container)).toEqual([]);
    });
  }
});

describe('glucose time and number helpers', () => {
  it('round-trips datetime-local values', () => {
    const date = new Date(2026, 11, 4, 9, 5);
    expect(toLocalInputValue(date)).toBe('2026-12-04T09:05');
    expect(fromLocalInputValue('2026-12-04T09:05')?.getTime()).toBe(date.getTime());
    expect(fromLocalInputValue('')).toBeUndefined();
  });

  it('parses decimal points and commas, rejecting anything else', () => {
    expect(parseDecimal('5,6')).toBe(5.6);
    expect(parseDecimal(' 120 ')).toBe(120);
    expect(parseDecimal('1e3')).toBeNaN();
    expect(parseDecimal('-5')).toBeNaN();
    expect(parseDecimal('')).toBeNaN();
  });
});
