import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Calendar, Clock, FileText, Globe, Loader2, QrCode, RefreshCw, Search, Server } from 'lucide-react'
import api from '../../lib/api'
import { formatDate, formatRupiah, getErrorMessage } from '../../lib/format'
import StatusBadge from '../../components/StatusBadge'

export default function ClientServicesPage() {
  const navigate = useNavigate()
  const [services, setServices] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [renewModal, setRenewModal] = useState(null)
  const [renewYears, setRenewYears] = useState(1)
  const [renewLoading, setRenewLoading] = useState(false)
  const [renewError, setRenewError] = useState('')

  const loadServices = useCallback(async () => {
    setLoading(true)
    try {
      const params = filter !== 'all' ? { status: filter } : {}
      const res = await api.get('/client/services', { params })
      setServices(res.data.services || [])
    } finally {
      setLoading(false)
    }
  }, [filter])

  useEffect(() => {
    loadServices()
  }, [loadServices])

  const handleRenewSubmit = async (e) => {
    e.preventDefault()
    if (!renewModal) return
    setRenewError('')
    setRenewLoading(true)
    try {
      const res = await api.post(`/client/services/${renewModal.id}/renew`, {
        duration_years: Number(renewYears),
      })
      setRenewModal(null)
      navigate(`/client/invoices/${res.data.invoice.id}`)
    } catch (err) {
      setRenewError(getErrorMessage(err, 'Gagal membuat invoice perpanjangan.'))
    } finally {
      setRenewLoading(false)
    }
  }

  const filteredServices = services.filter((svc) => {
    const q = search.trim().toLowerCase()
    if (!q) return true
    return svc.domain_name.toLowerCase().includes(q)
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Layanan Saya</h1>
        <p className="mt-1 text-sm text-slate-500">
          Pantau status aktivasi dan sisa masa aktif seluruh domain & hosting Anda.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: 'Semua' },
            { id: 'active', label: 'Aktif' },
            { id: 'expiring_soon', label: 'Segera Habis' },
            { id: 'waiting_verification', label: 'Verifikasi' },
            { id: 'pending_payment', label: 'Belum Aktif' },
            { id: 'expired', label: 'Kedaluwarsa' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                filter === tab.id ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-56">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama domain..."
            className="w-full rounded-xl border border-slate-300 py-2 pr-3 pl-9 text-xs focus:border-blue-500 focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex min-h-[30vh] items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        </div>
      ) : filteredServices.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-sm font-semibold text-slate-600">Tidak ada layanan untuk filter ini.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {filteredServices.map((svc) => {
            const isUnapproved = svc.status === 'pending_payment' || svc.status === 'waiting_verification'
            const canRenew = ['active', 'expired', 'suspended'].includes(svc.status)
            const totalCycleDays = Math.max(1, (svc.billing_cycle_years || 1) * 365)
            const progressPct =
              svc.days_remaining !== null && svc.days_remaining > 0
                ? Math.min(100, Math.round((svc.days_remaining / totalCycleDays) * 100))
                : 0

            return (
              <div
                key={svc.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center"
              >
                <div className="flex flex-1 items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    {svc.service_type === 'domain' ? <Globe className="h-5 w-5" /> : <Server className="h-5 w-5" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-mono text-base font-extrabold text-slate-900">{svc.domain_name}</h2>
                      <StatusBadge status={svc.display_status} customLabel={svc.status_label} />
                    </div>
                    <p className="mt-1 text-xs font-medium text-slate-600">
                      {svc.service_type === 'domain'
                        ? `Registrasi Domain ${svc.domain_tld?.tld || ''}`
                        : `Paket Hosting ${svc.hosting_plan?.name || ''}`}
                      {' • '}Biaya perpanjangan {formatRupiah(svc.renewal_price)}/thn
                    </p>

                    {isUnapproved ? (
                      <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                        <Clock className="h-3.5 w-3.5" />
                        {svc.status === 'waiting_verification'
                          ? 'Pembayaran Sedang Diverifikasi & Layanan Diproses (Masa aktif mulai setelah aktivasi Admin)'
                          : 'Belum Aktif — Menunggu Pembayaran'}
                      </p>
                    ) : (
                      <div className="mt-2.5 space-y-2">
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5 text-slate-400" />
                            Mulai: <strong>{formatDate(svc.started_at)}</strong>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5 text-slate-400" />
                            Berakhir: <strong>{formatDate(svc.expired_at)}</strong>
                          </span>
                          {svc.days_remaining !== null && (
                            <span
                              className={`font-bold ${
                                svc.days_remaining <= 0
                                  ? 'text-rose-600'
                                  : svc.days_remaining <= 30
                                  ? 'text-orange-600'
                                  : 'text-emerald-700'
                              }`}
                            >
                              {svc.days_remaining >= 0
                                ? `Sisa ${svc.days_remaining} hari`
                                : `Lewat ${Math.abs(svc.days_remaining)} hari`}
                            </span>
                          )}
                        </div>
                        {svc.days_remaining !== null && (
                          <div className="h-1.5 w-full max-w-sm overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full rounded-full ${
                                svc.days_remaining <= 0
                                  ? 'bg-rose-500'
                                  : svc.days_remaining <= 30
                                  ? 'bg-orange-500'
                                  : 'bg-emerald-500'
                              }`}
                              style={{ width: `${Math.max(4, progressPct)}%` }}
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {svc.status === 'pending_payment' && svc.latest_invoice_id && (
                    <Link
                      to={`/client/invoices/${svc.latest_invoice_id}`}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-blue-700"
                    >
                      <QrCode className="h-3.5 w-3.5" />
                      Bayar QRIS
                    </Link>
                  )}

                  {svc.status === 'waiting_verification' && svc.latest_invoice_id && (
                    <Link
                      to={`/client/invoices/${svc.latest_invoice_id}`}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Lihat Tagihan
                    </Link>
                  )}

                  {canRenew && (
                    <button
                      type="button"
                      onClick={() => {
                        setRenewModal(svc)
                        setRenewYears(1)
                        setRenewError('')
                      }}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-blue-600"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Perpanjang Sekarang
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Renewal Modal */}
      {renewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-extrabold text-slate-900">Perpanjang Layanan</h3>
            <p className="mt-1 font-mono text-sm font-semibold text-blue-600">{renewModal.domain_name}</p>

            {renewError && (
              <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                {renewError}
              </div>
            )}

            <form onSubmit={handleRenewSubmit} className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Pilih Durasi Perpanjangan</label>
                <select
                  value={renewYears}
                  onChange={(e) => setRenewYears(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                >
                  {[1, 2, 3].map((yr) => (
                    <option key={yr} value={yr}>
                      {yr} Tahun — {formatRupiah(renewModal.renewal_price * yr)}
                    </option>
                  ))}
                </select>
                <p className="mt-2 text-xs text-slate-500">
                  Masa aktif baru akan ditambahkan otomatis setelah pembayaran QRIS disetujui Admin.
                </p>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRenewModal(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={renewLoading}
                  className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {renewLoading ? 'Memproses...' : 'Buat Tagihan QRIS'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
