/**
 * EXAMPLE DATA for marketing illustrations only. These values are invented to show what the
 * interface looks like; they are never presented as a person's readings. Every visual that uses
 * them carries a visible "Example data" badge and a caption.
 */
export const TARGET = { low: 70, high: 180 } as const;

export type ReadingContext =
  'fasting' | 'afterBreakfast' | 'beforeLunch' | 'afterLunch' | 'beforeDinner' | 'bedtime';

export interface ExampleReading {
  hour: number;
  value: number;
  context?: ReadingContext;
  source: 'manual' | 'cgm';
}

export const exampleDay: ExampleReading[] = [
  { hour: 6.7, value: 98, context: 'fasting', source: 'manual' },
  { hour: 8, value: 121, source: 'cgm' },
  { hour: 9.3, value: 164, context: 'afterBreakfast', source: 'manual' },
  { hour: 10.5, value: 141, source: 'cgm' },
  { hour: 12, value: 108, context: 'beforeLunch', source: 'manual' },
  { hour: 13.2, value: 152, source: 'cgm' },
  { hour: 14.5, value: 192, context: 'afterLunch', source: 'manual' },
  { hour: 15.8, value: 158, source: 'cgm' },
  { hour: 17, value: 126, source: 'cgm' },
  { hour: 18.8, value: 112, context: 'beforeDinner', source: 'manual' },
  { hour: 20.3, value: 148, source: 'cgm' },
  { hour: 22.5, value: 118, context: 'bedtime', source: 'manual' },
];

export interface ExampleDaySummary {
  average: number;
  low: number;
  high: number;
}

export const exampleWeek: ExampleDaySummary[] = [
  { average: 128, low: 92, high: 176 },
  { average: 136, low: 98, high: 188 },
  { average: 124, low: 88, high: 168 },
  { average: 141, low: 101, high: 196 },
  { average: 131, low: 94, high: 172 },
  { average: 119, low: 84, high: 162 },
  { average: 127, low: 96, high: 170 },
];

export const formatHour = (hour: number) => {
  const h = Math.floor(hour);
  const m = Math.round((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

export const isInRange = (value: number) => value >= TARGET.low && value <= TARGET.high;

/** The moment shown on the hero dashboard: before and after an example manual entry at 18:48. */
export const entryReading: ExampleReading = exampleDay.find((r) => r.hour === 18.8)!;
export const readingsBeforeEntry = exampleDay.filter((r) => r.hour < entryReading.hour);
export const readingsAfterEntry = [...readingsBeforeEntry, entryReading];

/** Simple statistics over example readings (rounded the way the app will show them). */
export function exampleStats(readings: ExampleReading[]) {
  const total = readings.reduce((sum, r) => sum + r.value, 0);
  return {
    count: readings.length,
    average: Math.round(total / readings.length),
    timeInRange: Math.round(
      (readings.filter((r) => isInRange(r.value)).length / readings.length) * 100,
    ),
  };
}
