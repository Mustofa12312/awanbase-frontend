const STATUS_STYLES = {
  pending_payment: {
    label: 'Belum Bayar',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  waiting_verification: {
    label: 'Verifikasi',
    className: 'bg-blue-50 text-blue-800 border-blue-200',
  },
  active: {
    label: 'Aktif',
    className: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  paid: {
    label: 'Lunas',
    className: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  expiring_soon: {
    label: 'Segera Habis',
    className: 'bg-orange-50 text-orange-800 border-orange-200',
  },
  rejected: {
    label: 'Ditolak',
    className: 'bg-rose-50 text-rose-800 border-rose-200',
  },
  suspended: {
    label: 'Ditangguhkan',
    className: 'bg-rose-50 text-rose-800 border-rose-200',
  },
  expired: {
    label: 'Kedaluwarsa',
    className: 'bg-slate-100 text-slate-700 border-slate-300',
  },
  cancelled: {
    label: 'Dibatalkan',
    className: 'bg-slate-100 text-slate-500 border-slate-200',
  },
}

export default function StatusBadge({ status, customLabel }) {
  const cfg = STATUS_STYLES[status] || {
    label: status || '-',
    className: 'bg-slate-100 text-slate-700 border-slate-200',
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cfg.className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {customLabel || cfg.label}
    </span>
  )
}
