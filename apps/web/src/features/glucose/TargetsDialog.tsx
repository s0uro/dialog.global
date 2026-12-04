import { formatNumber } from '@glucotrack/i18n';
import { GLUCOSE_UNITS, type GlucoseUnit, type Preferences } from '@glucotrack/shared-types';
import { displayDecimals, glucoseForDisplay } from '@glucotrack/validation';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Button, Dialog, SelectField, TextField } from '../../components/ui/index.ts';
import { glucoseErrorMessage, useSavePreferences } from './hooks.ts';
import { browserTimeZone, parseDecimal, timeZoneOptions } from './time.ts';

/** Server limits for a target range, in mg/dL (see HealthProfile.UpdatePreferences). */
const LIMITS_MG = { min: 54, max: 300, width: 20 };

interface TargetsDialogProps {
  open: boolean;
  preferences: Preferences;
  onClose: () => void;
  onSaved: () => void;
}

export function TargetsDialog(props: TargetsDialogProps) {
  const { t } = useTranslation('glucose');
  return (
    <Dialog
      open={props.open}
      onClose={props.onClose}
      title={t('targets.title')}
      description={t('targets.description')}
    >
      {props.open && <TargetsForm {...props} />}
    </Dialog>
  );
}

const show = (mg: number, unit: GlucoseUnit, locale: string) =>
  formatNumber(glucoseForDisplay(mg, 'mgPerDl', unit), locale, displayDecimals(unit));

function TargetsForm({ preferences, onClose, onSaved }: TargetsDialogProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? 'en';
  // Before the user saves preferences, suggest the browser's zone instead of the UTC default.
  const initialZone = preferences.updatedAtUtc ? preferences.timeZone : browserTimeZone();
  const [unit, setUnit] = useState<GlucoseUnit>(preferences.glucoseUnit);
  const [low, setLow] = useState(String(preferences.targetLow));
  const [high, setHigh] = useState(String(preferences.targetHigh));
  const [timeZone, setTimeZone] = useState(initialZone);
  const [error, setError] = useState<string>();
  const save = useSavePreferences();

  const changeUnit = (next: GlucoseUnit) => {
    // Convert what was typed so the range stays the same when switching units.
    const convert = (text: string) => {
      const value = parseDecimal(text);
      return Number.isNaN(value) ? text : String(glucoseForDisplay(value, unit, next));
    };
    setLow(convert(low));
    setHigh(convert(high));
    setUnit(next);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const lowValue = parseDecimal(low);
    const highValue = parseDecimal(high);
    if (Number.isNaN(lowValue) || Number.isNaN(highValue)) {
      setError(t('validation:number'));
      return;
    }
    if (lowValue >= highValue) {
      setError(t('glucose:targets.order'));
      return;
    }
    setError(undefined);
    save.mutate(
      { glucoseUnit: unit, targetLow: lowValue, targetHigh: highValue, timeZone },
      { onSuccess: onSaved },
    );
  };

  const rangeHint = t('glucose:targets.invalid', {
    min: show(LIMITS_MG.min, unit, locale),
    max: show(LIMITS_MG.max, unit, locale),
    width: show(LIMITS_MG.width, unit, locale),
    unit: t(`glucose:units.${unit}`),
  });
  const serverError = save.isError ? glucoseErrorMessage(t, save.error) : undefined;

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      {(error ?? serverError) && (
        <Alert tone="critical" title={error ?? serverError}>
          {rangeHint}
        </Alert>
      )}
      <SelectField
        label={t('glucose:targets.unit')}
        value={unit}
        onChange={(e) => changeUnit(e.target.value as GlucoseUnit)}
        options={GLUCOSE_UNITS.map((u) => ({ value: u, label: t(`glucose:units.${u}`) }))}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label={t('glucose:targets.low')}
          inputMode="decimal"
          suffix={t(`glucose:units.${unit}`)}
          value={low}
          onChange={(e) => setLow(e.target.value)}
          required
        />
        <TextField
          label={t('glucose:targets.high')}
          inputMode="decimal"
          suffix={t(`glucose:units.${unit}`)}
          value={high}
          onChange={(e) => setHigh(e.target.value)}
          required
        />
      </div>
      <SelectField
        label={t('glucose:targets.timeZone')}
        value={timeZone}
        onChange={(e) => setTimeZone(e.target.value)}
        options={timeZoneOptions(initialZone, preferences.timeZone).map((z) => ({
          value: z,
          label: z,
        }))}
      />
      <p className="text-body-sm text-text-secondary">{t('glucose:targets.timeZoneHint')}</p>
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          {t('actions.cancel')}
        </Button>
        <Button type="submit" loading={save.isPending}>
          {t('glucose:targets.save')}
        </Button>
      </div>
    </form>
  );
}
