export default function Badge({ children, color = 'slate', className = '' }) {
  const colors = {
    slate: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    indigo: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
    emerald: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
    rose: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
    amber: 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
    sky: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${colors[color] || colors.slate} ${className}`}
    >
      {children}
    </span>
  );
}

const STATUS_COLOR_MAP = {
  Active: 'emerald',
  Inactive: 'slate',
  Pending: 'amber',
  Approved: 'emerald',
  Rejected: 'rose',
  Cancelled: 'slate',
};

export function StatusBadge({ status, className = '' }) {
  return (
    <Badge color={STATUS_COLOR_MAP[status] || 'slate'} className={className}>
      {status}
    </Badge>
  );
}
