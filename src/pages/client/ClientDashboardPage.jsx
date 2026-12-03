import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, ArrowRight, FileText, Globe, Loader2, QrCode, Server } from 'lucide-react'
import api from '../../lib/api'
import { formatDate, formatRupiah } from '../../lib/format'
import StatusBadge from '../../components/StatusBadge'

export default function ClientDashboardPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get('/client/dashboard')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
      </div>
    )
  }

  const summary = data?.summary || {}
  const expiring = data?.expiring_services || []
  const recentServices = data?.recent_services || []
  const recentInvoices = data?.recent_invoices || []

  const actionableInvoice = recentInvoices.find(
    (inv) => inv.status === 'pending_payment' || inv.status === 'rejected'
  )

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Ringkasan Layanan Anda</h1>
        <p className="mt-1 text-sm text-slate-500">
          Pantau masa aktif domain, paket hosting, dan status tagihan secara transparan.
        </p>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Domain Aktif', value: summary.active_domains ?? 0, icon: Globe, color: 'text-blue-600 bg-blue-50' },
          { label: 'Hosting Aktif', value: summary.active_hosting ?? 0, icon: Server, color: 'text-emerald-600 bg-emerald-50' },
          { label: 'Tagihan Terbuka', value: summary.unpaid_invoices ?? 0, icon: FileText, color: 'text-amber-600 bg-amber-50' },
          { label: 'Hampir Habis (≤30h)', value: summary.expiring_soon ?? 0, icon: AlertTriangle, color: 'text-orange-600 bg-orange-50' },
        ].map((card) => {
          const Icon = card.icon
          return (
            <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">{card.label}</span>
                <div className={`rounded-xl p-2 ${card.color}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 font-mono text-2xl font-extrabold text-slate-900">{card.value}</p>
            </div>
          )
        })}
      </div>

      {/* Actionable unpaid invoice banner */}
      {actionableInvoice && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <QrCode className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />
              <div>
                <h2 className="text-sm font-bold text-blue-950">
                  Tagihan {actionableInvoice.invoice_number} Menunggu Pembayaran
                </h2>
                <p className="mt-0.5 text-xs text-blue-800">
                  Total QRIS pas: <strong className="font-mono">{formatRupiah(actionableInvoice.total_amount)}</strong>.
                  Layanan aktif setelah pembayaran diverifikasi Admin.
                </p>
              </div>
            </div>
            <Link
              to={`/client/invoices/${actionableInvoice.id}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
            >
              Bayar QRIS Sekarang <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}

      {/* Expiring soon alert banner */}
      {expiring.length > 0 && (
        <div className="rounded-2xl border border-orange-200 bg-orange-50 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-orange-600" />
              <div>
                <h2 className="text-sm font-bold text-orange-950">
                  {expiring.length} Layanan Akan Berakhir Dalam 30 Hari
                </h2>
                <p className="mt-0.5 text-xs text-orange-800">
                  Perpanjang sebelum tanggal jatuh tempo agar website dan email Anda tetap aktif tanpa gangguan.
                </p>
              </div>
            </div>
            <Link
              to="/client/services"
              className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2 text-xs font-bold text-white hover:bg-orange-700"
            >
              Perpanjang Sekarang <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}

      {/* Recent Services & Invoices */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Layanan Terbaru</h2>
            <Link to="/client/services" className="text-xs font-bold text-blue-600 hover:underline">
              Lihat Semua
            </Link>
          </div>
          <div className="mt-4 divide-y divide-slate-100">
            {recentServices.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">Belum ada layanan terdaftar.</p>
            ) : (
              recentServices.map((svc) => (
                <div key={svc.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-mono text-sm font-bold text-slate-900">{svc.domain_name}</p>
                    <p className="text-xs text-slate-500">
                      {svc.service_type === 'domain'
                        ? `Domain ${svc.domain_tld?.tld || ''}`
                        : `Hosting ${svc.hosting_plan?.name || ''}`}
                      {svc.expired_at ? ` • Berakhir ${formatDate(svc.expired_at)}` : ' • Masa aktif belum dimulai'}
                    </p>
                  </div>
                  <StatusBadge status={svc.display_status} customLabel={svc.status_label} />
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Tagihan Terbaru</h2>
            <Link to="/client/invoices" className="text-xs font-bold text-blue-600 hover:underline">
              Lihat Semua
            </Link>
          </div>
          <div className="mt-4 divide-y divide-slate-100">
            {recentInvoices.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">Belum ada tagihan.</p>
            ) : (
              recentInvoices.map((inv) => (
                <Link
                  key={inv.id}
                  to={`/client/invoices/${inv.id}`}
                  className="flex items-center justify-between gap-3 py-3 transition hover:bg-slate-50"
                >
                  <div>
                    <p className="font-mono text-sm font-bold text-slate-900">{inv.invoice_number}</p>
                    <p className="font-mono text-xs text-slate-500">{formatRupiah(inv.total_amount)}</p>
                  </div>
                  <StatusBadge status={inv.status} customLabel={inv.status_label} />
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
