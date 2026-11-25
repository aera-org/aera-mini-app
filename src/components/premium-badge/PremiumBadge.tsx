import { useTranslation } from 'react-i18next';

import { CrownIcon } from '@/assets/icons';
import { cn } from '@/common/utils';

import s from './PremiumBadge.module.scss';

type PremiumBadgeProps = {
  className?: string;
};

export function PremiumBadge({ className }: PremiumBadgeProps) {
  const { t } = useTranslation();

  return (
    <span className={cn(s.badge, [className])}>
      <CrownIcon className={s.icon} aria-hidden="true" />
      <span className={s.label}>{t('scenario.premium')}</span>
    </span>
  );
}
