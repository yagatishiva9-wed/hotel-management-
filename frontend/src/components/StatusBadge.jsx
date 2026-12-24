const STATUS_STYLES = {
  Pending: 'bg-amber-100 text-amber-800 border-amber-200',
  Confirmed: 'bg-sky-100 text-sky-800 border-sky-200',
  'Checked-in': 'bg-indigo-100 text-indigo-800 border-indigo-200',
  'Checked-out': 'bg-slate-100 text-slate-700 border-slate-200',
  Preparing: 'bg-orange-100 text-orange-800 border-orange-200',
  Ready: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Served: 'bg-teal-100 text-teal-800 border-teal-200',
  Seated: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  Completed: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  'In Progress': 'bg-sky-100 text-sky-800 border-sky-200',
  Cancelled: 'bg-rose-100 text-rose-800 border-rose-200',
  Paid: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Unpaid: 'bg-amber-100 text-amber-800 border-amber-200',
  Created: 'bg-sky-100 text-sky-800 border-sky-200',
  Failed: 'bg-rose-100 text-rose-800 border-rose-200',
  Refunded: 'bg-purple-100 text-purple-800 border-purple-200',
  available: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  occupied: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  cleaning: 'bg-amber-100 text-amber-800 border-amber-200',
  reserved: 'bg-sky-100 text-sky-800 border-sky-200',
  maintenance: 'bg-rose-100 text-rose-800 border-rose-200',
  active: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  on_leave: 'bg-amber-100 text-amber-800 border-amber-200',
  inactive: 'bg-slate-100 text-slate-700 border-slate-200',
};

export const StatusBadge = ({ status }) => {
  const cls = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${cls}`}
    >
      {String(status || '').replace('_', ' ')}
    </span>
  );
};
