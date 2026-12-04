import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Globe,
  Loader2,
  MessageCircle,
  Wallet,
  X,
} from 'lucide-react'
import api from '../../lib/api'
import { formatDate, formatRupiah, getErrorMessage } from '../../lib/format'
import StatusBadge from '../../components/StatusBadge'

export default function AdminDashboardPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [sendingWaId, setSendingWaId] = useState(null)
  const [waModal, setWaModal] = useState(null)
  const [waError, setWaError] = useState('')
  const [copiedWa, setCopiedWa] = useState(false)

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false))
  }, [])

  const handleQuickWhatsapp = async (svc) => {
    setSendingWaId(svc.id)
    setWaError('')
    setCopiedWa(false)
    try {
      const res = await api.post(`/admin/services/${svc.id}/whatsapp-reminder`, {
        create_renewal_invoice: true,
      })
      setWaModal({ service: svc, result: res.data })
    } catch (err) {
      setWaError(getErrorMessage(err, 'Gagal menyiapkan pesan WhatsApp.'))
    } finally {
      setSendingWaId(null)
    }
  }

  const copyWaText = async () => {
    if (!waModal?.result?.text) return
    try {
      await navigator.clipboard.writeText(waModal.result.text)
      setCopiedWa(true)
      setTimeout(() => setCopiedWa(false), 2000)
    } catch {
      // ignore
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

      {waError && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-800">
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4" /> {waError}
          </span>
          <button type="button" onClick={() => setWaError('')}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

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
                    onClick={() => handleQuickWhatsapp(svc)}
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

      {/* WhatsApp Preview Modal */}
      {waModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">Pengingat Perpanjangan WhatsApp</h3>
                <p className="mt-0.5 text-xs text-slate-600">
                  Klien: <strong>{waModal.service.user?.name}</strong> (+{waModal.service.user?.phone || '-'})
                </p>
              </div>
              <button type="button" onClick={() => setWaModal(null)} className="text-slate-400 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>

            {waModal.result?.invoice && (
              <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs text-blue-900">
                Invoice QRIS Perpanjangan:{' '}
                <strong className="font-mono">{waModal.result.invoice.invoice_number}</strong> •{' '}
                <strong className="font-mono">{formatRupiah(waModal.result.invoice.total_amount)}</strong>
              </div>
            )}

            <textarea
              readOnly
              rows={7}
              value={waModal.result?.text || ''}
              className="mt-4 w-full rounded-xl border border-slate-300 bg-slate-50 p-3 text-xs text-slate-800"
            />

            <div className="mt-4 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={copyWaText}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <Copy className="h-3.5 w-3.5" />
                {copiedWa ? 'Pesan Disalin!' : 'Salin Pesan'}
              </button>
              <a
                href={waModal.result?.whatsapp_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <MessageCircle className="h-4 w-4" />
                Buka WhatsApp Klien
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
