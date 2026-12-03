import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Globe,
  Loader2,
  MessageCircle,
  Wallet,
} from 'lucide-react'
import api from '../../lib/api'
import { formatDate, formatRupiah, getErrorMessage } from '../../lib/format'
import StatusBadge from '../../components/StatusBadge'

export default function AdminDashboardPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [sendingWaId, setSendingWaId] = useState(null)

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false))
  }, [])

  const handleQuickWhatsapp = async (serviceId) => {
    setSendingWaId(serviceId)
    try {
      const res = await api.post(`/admin/services/${serviceId}/whatsapp-reminder`, {
        create_renewal_invoice: true,
      })
      window.open(res.data.whatsapp_url, '_blank', 'noopener,noreferrer')
    } catch (err) {
      alert(getErrorMessage(err, 'Gagal menyiapkan pesan WhatsApp.'))
    } finally {
      setSendingWaId(null)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
      </div>
    )
  }

  const m = data?.metrics || {}
  const waitingInvoices = data?.waiting_invoices || []
  const expiringSoon = data?.expiring_soon_services || []

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Dashboard Admin</h1>
          <p className="mt-1 text-sm text-slate-500">
            Ringkasan pendapatan, antrean verifikasi QRIS, dan pemantauan layanan hampir habis.
          </p>
        </div>
        <Link
          to="/admin/orders"
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-blue-700"
        >
          + Buat Direct Order Klien
        </Link>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Pendapatan Bulan Ini</span>
            <div className="rounded-xl bg-emerald-50 p-2 text-emerald-600">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-mono text-xl font-extrabold text-slate-900">
            {formatRupiah(m.verified_revenue_this_month)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Total terverifikasi: {formatRupiah(m.verified_revenue_total)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Menunggu Verifikasi</span>
            <div className="rounded-xl bg-blue-50 p-2 text-blue-600">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-mono text-2xl font-extrabold text-slate-900">{m.waiting_verification_count ?? 0}</p>
          <p className="mt-1 text-[11px] text-slate-500">{m.pending_payment_count ?? 0} tagihan belum dibayar</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Layanan Aktif</span>
            <div className="rounded-xl bg-indigo-50 p-2 text-indigo-600">
              <Globe className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-mono text-2xl font-extrabold text-slate-900">{m.active_services_count ?? 0}</p>
          <p className="mt-1 text-[11px] text-slate-500">Domain & hosting berjalan</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Hampir Habis (≤30 Hari)</span>
            <div className="rounded-xl bg-orange-50 p-2 text-orange-600">
              <AlertTriangle className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-mono text-2xl font-extrabold text-slate-900">{m.expiring_soon_count ?? 0}</p>
          <p className="mt-1 text-[11px] text-slate-500">Prioritas pengingat perpanjangan</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Waiting verification queue */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-slate-900">Antrean Verifikasi Pembayaran</h2>
            <Link to="/admin/verifications" className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:underline">
              Proses Antrean <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-3 divide-y divide-slate-100">
            {waitingInvoices.length === 0 ? (
              <div className="flex flex-col items-center py-8 text-center text-slate-500">
                <CheckCircle2 className="h-8 w-8 text-emerald-500" />
                <p className="mt-2 text-sm font-semibold">Semua pembayaran sudah diverifikasi!</p>
              </div>
            ) : (
              waitingInvoices.map((inv) => (
                <div key={inv.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-mono text-sm font-bold text-slate-900">{inv.invoice_number}</p>
                    <p className="text-xs text-slate-600">
                      {inv.user?.name} •{' '}
                      <span className="font-mono font-bold text-blue-700">{formatRupiah(inv.total_amount)}</span>
                    </p>
                  </div>
                  <Link
                    to="/admin/verifications"
                    className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700"
                  >
                    Periksa
                  </Link>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Expiring soon priority list */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-slate-900">Prioritas Perpanjangan (≤30 Hari)</h2>
            <Link to="/admin/services" className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:underline">
              Semua Layanan <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-3 divide-y divide-slate-100">
            {expiringSoon.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                Tidak ada layanan yang akan kedaluwarsa dalam 30 hari ke depan.
              </p>
            ) : (
              expiringSoon.map((svc) => (
                <div key={svc.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-bold text-slate-900">{svc.domain_name}</span>
                      <StatusBadge status={svc.display_status} />
                    </div>
                    <p className="text-xs text-slate-500">
                      {svc.user?.name} • Habis {formatDate(svc.expired_at)} ({svc.days_remaining} hari lagi)
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={sendingWaId === svc.id}
                    onClick={() => handleQuickWhatsapp(svc.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 disabled:opacity-60"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    {sendingWaId === svc.id ? 'Menyiapkan...' : 'Kirim WA'}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
