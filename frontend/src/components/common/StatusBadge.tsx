import type { AccountStatus } from '../../types';

const STATUS_MAP: Record<AccountStatus, { label: string; classes: string }> = {
  ACTIVE: { label: 'Active', classes: 'bg-lime-200/80 text-lime-950 border-lime-300' },
  PENDING_VERIFICATION: { label: 'Verify Email', classes: 'bg-amber-100 text-amber-900 border-amber-200' },
  PENDING_APPROVAL: { label: 'Pending Approval', classes: 'bg-sky-100 text-sky-900 border-sky-200' },
  EXPIRED: { label: 'Expired', classes: 'bg-rose-100 text-rose-900 border-rose-200' },
  REACTIVATION_PENDING: { label: 'Reactivation Pending', classes: 'bg-amber-100 text-amber-900 border-amber-200' },
  DEACTIVATED: { label: 'Deactivated', classes: 'bg-slate-200 text-slate-700 border-slate-300' },
  REJECTED: { label: 'Rejected', classes: 'bg-rose-100 text-rose-900 border-rose-200' }
};

export function StatusBadge({ status }: { status: AccountStatus }) {
  const cfg = STATUS_MAP[status] || { label: status, classes: 'bg-slate-100 text-slate-700 border-slate-200' };
  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${cfg.classes}`}>
      {cfg.label}
    </span>
  );
}
