import { useTranslation } from 'react-i18next';
import { Badge } from '../../components/ui/Badge.tsx';
import type { Availability } from '../../components/shell/navigation.ts';

export function AvailabilityBadge({ availability }: { availability: Availability }) {
  const { t } = useTranslation('shell');
  return availability === 'available' ? (
    <Badge tone="success">{t('phase.available')}</Badge>
  ) : (
    <Badge tone="info">{t(`phase.${availability}`)}</Badge>
  );
}
