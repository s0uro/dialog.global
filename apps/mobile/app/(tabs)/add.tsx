import { useTranslation } from 'react-i18next';
import { AppText } from '../../src/components/AppText';
import { ListRow } from '../../src/components/ListRow';
import { PhaseBadge } from '../../src/components/PhaseBadge';
import { Screen } from '../../src/components/Screen';
import { Section } from '../../src/components/Section';

/**
 * Every quick action is listed with the phase that delivers it. The rows are deliberately not
 * pressable: nothing here pretends to record data before its module exists.
 */
const actions = [
  { id: 'glucose', icon: 'water-outline', phase: 'phase3' },
  { id: 'meal', icon: 'restaurant-outline', phase: 'phase3' },
  { id: 'insulin', icon: 'eyedrop-outline', phase: 'phase4' },
  { id: 'medication', icon: 'medkit-outline', phase: 'phase4' },
  { id: 'activity', icon: 'walk-outline', phase: 'phase4' },
] as const;

export default function AddScreen() {
  const { t } = useTranslation('shell');
  return (
    <Screen>
      <AppText variant="body" tone="muted">
        {t('mobile.add.intro')}
      </AppText>
      <Section title={t('mobile.add.title')}>
        {actions.map((action, index) => (
          <ListRow
            key={action.id}
            icon={action.icon}
            label={t(`mobile.add.${action.id}`)}
            trailing={<PhaseBadge label={t(`phase.${action.phase}`)} />}
            last={index === actions.length - 1}
          />
        ))}
      </Section>
    </Screen>
  );
}
