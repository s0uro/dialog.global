import { formatNumber } from '@glucotrack/i18n';
import {
  GLUCOSE_UNITS,
  MEASUREMENT_CONTEXTS,
  type GlucoseReading,
  type GlucoseUnit,
  type MeasurementContext,
} from '@glucotrack/shared-types';
import { displayDecimals, isPlausibleGlucose, plausibleRange } from '@glucotrack/validation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { Alert, Button, Dialog, SelectField, TextField } from '../../components/ui/index.ts';
import { glucoseErrorMessage, useSaveReading } from './hooks.ts';
import { fromLocalInputValue, parseDecimal, toLocalInputValue } from './time.ts';

/** Mirrors the API: readings up to 5 minutes ahead are accepted (clock differences). */
const FUTURE_TOLERANCE_MS = 5 * 60 * 1000;
const NOTE_MAX = 500;

const schema = z
  .object({
    value: z.string(),
    unit: z.enum(GLUCOSE_UNITS),
    measuredAt: z.string(),
    context: z.enum(MEASUREMENT_CONTEXTS),
    note: z.string().max(NOTE_MAX, { error: 'validation:tooLong' }),
  })
  .superRefine((v, ctx) => {
    const value = parseDecimal(v.value);
    if (v.value.trim() === '') {
      ctx.addIssue({ code: 'custom', path: ['value'], message: 'validation:required' });
    } else if (Number.isNaN(value)) {
      ctx.addIssue({ code: 'custom', path: ['value'], message: 'validation:number' });
    } else if (!isPlausibleGlucose(value, v.unit)) {
      ctx.addIssue({ code: 'custom', path: ['value'], message: 'validation:glucose.outOfRange' });
    }
    const at = fromLocalInputValue(v.measuredAt);
    if (!at) {
      ctx.addIssue({ code: 'custom', path: ['measuredAt'], message: 'validation:required' });
    } else if (at.getTime() > Date.now() + FUTURE_TOLERANCE_MS) {
      ctx.addIssue({ code: 'custom', path: ['measuredAt'], message: 'glucose:form.future' });
    }
  });

type FormValues = z.infer<typeof schema>;

interface ReadingFormDialogProps {
  open: boolean;
  /** The reading to edit; omitted to add a new one. */
  reading?: GlucoseReading | undefined;
  defaultUnit: GlucoseUnit;
  onClose: () => void;
  onSaved: (reading: GlucoseReading) => void;
}

function initialValues(reading: GlucoseReading | undefined, unit: GlucoseUnit): FormValues {
  return reading
    ? {
        value: String(reading.value),
        unit: reading.unit,
        measuredAt: toLocalInputValue(new Date(reading.measuredAtUtc)),
        context: reading.context,
        note: reading.note ?? '',
      }
    : {
        value: '',
        unit,
        measuredAt: toLocalInputValue(new Date()),
        context: 'unspecified',
        note: '',
      };
}

/** Adds or edits a manual reading. Mounted fresh each time it opens, so it starts clean. */
export function ReadingFormDialog(props: ReadingFormDialogProps) {
  const { t } = useTranslation();
  return (
    <Dialog
      open={props.open}
      onClose={props.onClose}
      title={t(props.reading ? 'glucose:form.editTitle' : 'glucose:form.addTitle')}
    >
      {props.open && <ReadingForm {...props} />}
    </Dialog>
  );
}

function ReadingForm({ reading, defaultUnit, onClose, onSaved }: ReadingFormDialogProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? 'en';
  const save = useSaveReading();
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: initialValues(reading, defaultUnit),
    mode: 'onTouched',
  });
  const unit = useWatch({ control: form.control, name: 'unit' });
  const errors = form.formState.errors;

  const valueError = (() => {
    const message = errors.value?.message;
    if (!message) return undefined;
    if (message === 'validation:glucose.outOfRange') {
      const range = plausibleRange(unit);
      const decimals = displayDecimals(unit);
      return t(message, {
        min: formatNumber(range.min, locale, decimals),
        max: formatNumber(range.max, locale, decimals),
        unit: t(`glucose:units.${unit}`),
      });
    }
    return t(message);
  })();
  const fieldError = (name: 'measuredAt' | 'note') => {
    const message = errors[name]?.message;
    return message ? t(message) : undefined;
  };

  const submit = form.handleSubmit((values) => {
    const note = values.note.trim();
    save.mutate(
      {
        id: reading?.id,
        input: {
          value: parseDecimal(values.value),
          unit: values.unit,
          measuredAt: fromLocalInputValue(values.measuredAt)!.toISOString(),
          context: values.context as MeasurementContext,
          ...(note ? { note } : {}),
        },
      },
      { onSuccess: onSaved },
    );
  });

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      {save.isError && <Alert tone="critical" title={glucoseErrorMessage(t, save.error)} />}
      <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
        <TextField
          label={t('glucose:form.value')}
          inputMode="decimal"
          autoComplete="off"
          required
          data-autofocus
          error={valueError}
          {...form.register('value')}
        />
        <SelectField
          label={t('glucose:form.unit')}
          options={GLUCOSE_UNITS.map((u) => ({ value: u, label: t(`glucose:units.${u}`) }))}
          {...form.register('unit')}
        />
      </div>
      <TextField
        type="datetime-local"
        label={t('glucose:form.measuredAt')}
        hint={t('glucose:form.measuredAtHint')}
        required
        error={fieldError('measuredAt')}
        {...form.register('measuredAt')}
      />
      <SelectField
        label={t('glucose:form.context')}
        options={MEASUREMENT_CONTEXTS.map((c) => ({ value: c, label: t(`glucose:contexts.${c}`) }))}
        {...form.register('context')}
      />
      <TextField
        label={t('glucose:form.note')}
        hint={t('glucose:form.noteHint')}
        maxLength={NOTE_MAX}
        error={fieldError('note')}
        {...form.register('note')}
      />
      <p className="text-body-sm text-text-secondary">{t('glucose:form.safety')}</p>
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          {t('actions.cancel')}
        </Button>
        <Button type="submit" loading={save.isPending}>
          {t('glucose:form.save')}
        </Button>
      </div>
    </form>
  );
}
