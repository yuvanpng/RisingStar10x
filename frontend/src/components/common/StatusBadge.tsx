import type { AccountStatus } from '../../types';
import { useLanguage } from '../../context/LanguageContext';

const STATUS_MAP: Record<AccountStatus, { classes: string }> = {
  ACTIVE: { classes: 'bg-lime-200/80 text-lime-950 border-lime-300' },
  PENDING_VERIFICATION: { classes: 'bg-amber-100 text-amber-900 border-amber-200' },
  PENDING_APPROVAL: { classes: 'bg-sky-100 text-sky-900 border-sky-200' },
  EXPIRED: { classes: 'bg-rose-100 text-rose-900 border-rose-200' },
  REACTIVATION_PENDING: { classes: 'bg-amber-100 text-amber-900 border-amber-200' },
  DEACTIVATED: { classes: 'bg-slate-200 text-slate-700 border-slate-300' },
  REJECTED: { classes: 'bg-rose-100 text-rose-900 border-rose-200' }
};

export function StatusBadge({ status }: { status: AccountStatus }) {
  const { t } = useLanguage();
  const cfg = STATUS_MAP[status] || { classes: 'bg-slate-100 text-slate-700 border-slate-200' };
  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${cfg.classes}`}>
      {t(`status.${status}`)}
    </span>
  );
}
