const BADGE_STYLES = {
  // Green
  completed: 'bg-emerald-100 text-emerald-700',
  paid: 'bg-emerald-100 text-emerald-700',
  available: 'bg-emerald-100 text-emerald-700',
  active: 'bg-emerald-100 text-emerald-700',
  signed: 'bg-emerald-100 text-emerald-700',
  accepted: 'bg-emerald-100 text-emerald-700',
  done: 'bg-emerald-100 text-emerald-700',
  processed: 'bg-emerald-100 text-emerald-700',
  aa: 'bg-emerald-100 text-emerald-700',
  none: 'bg-emerald-100 text-emerald-700',

  // Blue / Teal
  booked: 'bg-sky-100 text-sky-700',
  scheduled: 'bg-sky-100 text-sky-700',
  in_use: 'bg-sky-100 text-sky-700',
  in_progress: 'bg-teal-100 text-teal-700',
  ai_processed: 'bg-indigo-100 text-indigo-700',
  reported: 'bg-teal-100 text-teal-700',

  // Amber
  checked_in: 'bg-amber-100 text-amber-800',
  unpaid: 'bg-amber-100 text-amber-800',
  pending: 'bg-amber-100 text-amber-800',
  draft: 'bg-amber-100 text-amber-800',
  running: 'bg-amber-100 text-amber-800',
  received: 'bg-amber-100 text-amber-800',
  unknown: 'bg-slate-100 text-slate-700',

  // Red
  cancelled: 'bg-rose-100 text-rose-700',
  no_show: 'bg-rose-100 text-rose-700',
  missed: 'bg-rose-100 text-rose-700',
  stopped: 'bg-rose-100 text-rose-700',
  voided: 'bg-rose-100 text-rose-700',
  maintenance: 'bg-rose-100 text-rose-700',
  rejected: 'bg-rose-100 text-rose-700',
  failed: 'bg-rose-100 text-rose-700',
  error: 'bg-rose-100 text-rose-700',
  ae: 'bg-rose-100 text-rose-700',
  ar: 'bg-rose-100 text-rose-700',
  hbv: 'bg-rose-100 text-rose-700',
  hcv: 'bg-rose-100 text-rose-700',
};

export default function StatusBadge({ status }) {
  const key = String(status || 'unknown').toLowerCase();
  const style = BADGE_STYLES[key] || 'bg-slate-100 text-slate-700';
  const label = key.replace(/_/g, ' ');

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${style}`}
    >
      {label}
    </span>
  );
}