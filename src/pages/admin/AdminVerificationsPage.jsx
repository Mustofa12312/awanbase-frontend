import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, Download, ExternalLink, Loader2, Search, XCircle } from 'lucide-react'
import api, { downloadAuthorizedPdf } from '../../lib/api'
import { formatDate, formatDateTime, formatRupiah, getErrorMessage, splitUniqueCode } from '../../lib/format'
import StatusBadge from '../../components/StatusBadge'

export default function AdminVerificationsPage() {
  const [invoices, setInvoices] = useState([])
  const [counts, setCounts] = useState({})
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('waiting_verification')
  const [search, setSearch] = useState('')

  const [approveTarget, setApproveTarget] = useState(null)
  const [serviceDetails, setServiceDetails] = useState({})
  const [approveNotes, setApproveNotes] = useState('')
  const [serviceInputs, setServiceInputs] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [actionError, setActionError] = useState('')

  const [rejectTarget, setRejectTarget] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [proofPreviewUrl, setProofPreviewUrl] = useState('')

  const fetchInvoices = useCallback(() => {
    return api.get('/admin/verifications', {
      params: {
        status: statusFilter,
        ...(search.trim() ? { search: search.trim() } : {}),
      },
    })
  }, [statusFilter, search])

  const loadInvoices = async () => {
    try {
      const res = await fetchInvoices()
      setInvoices(res.data.invoices || [])
      setCounts(res.data.counts || {})
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    fetchInvoices()
      .then((res) => {
        if (!active) return
        setInvoices(res.data.invoices || [])
        setCounts(res.data.counts || {})
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [fetchInvoices])

  const openApproveModal = async (inv) => {
    setActionError('')
    setApproveNotes('')
    try {
      const res = await api.get(`/admin/verifications/${inv.id}`)
      const detail = res.data.invoice
      const detailsMap = res.data.service_details || {}
      setServiceDetails(detailsMap)

      const map = {}
      ;(detail.order?.items || []).forEach((item) => {
        const svcDetail = detailsMap[item.client_service_id] || {}
        map[item.client_service_id] = {
          started_at: detail.order.order_type === 'new' ? svcDetail.projected_started_at || '' : '',
          expired_at: svcDetail.projected_expired_at || '',
          internal_notes: svcDetail.internal_notes || '',
        }
      })
      setServiceInputs(map)
      setApproveTarget(detail)
    } catch (err) {
      setActionError(getErrorMessage(err))
    }
  }

  const handleApproveSubmit = async (e) => {
    e.preventDefault()
    if (!approveTarget) return
    setActionError('')
    setSubmitting(true)
    try {
      const servicesPayload = {}
      Object.entries(serviceInputs).forEach(([svcId, vals]) => {
        const entry = {}
        if (vals.started_at) entry.started_at = vals.started_at
        if (vals.expired_at) entry.expired_at = vals.expired_at
        if (vals.internal_notes !== undefined) entry.internal_notes = vals.internal_notes
        servicesPayload[svcId] = entry
      })

      await api.post(`/admin/verifications/${approveTarget.id}/approve`, {
        admin_notes: approveNotes || null,
        services: servicesPayload,
      })
      setApproveTarget(null)
      window.dispatchEvent(new Event('awanbase:verifications-updated'))
      await loadInvoices()
    } catch (err) {
      setActionError(getErrorMessage(err, 'Gagal menyetujui pembayaran.'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleRejectSubmit = async (e) => {
    e.preventDefault()
    if (!rejectTarget) return
    setActionError('')
    setSubmitting(true)
    try {
      await api.post(`/admin/verifications/${rejectTarget.id}/reject`, {
        rejection_reason: rejectReason,
      })
      setRejectTarget(null)
      setRejectReason('')
      window.dispatchEvent(new Event('awanbase:verifications-updated'))
      await loadInvoices()
    } catch (err) {
      setActionError(getErrorMessage(err, 'Gagal menolak pembayaran.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Antrean Verifikasi Pembayaran</h1>
          <p className="mt-1 text-sm text-slate-500">
            Cocokkan mutasi dengan kode unik 3 digit, aktifkan layanan, dan kunci masa berlaku klien.
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'waiting_verification', label: 'Menunggu Verifikasi' },
            { id: 'pending_payment', label: 'Belum Bayar' },
            { id: 'paid', label: 'Lunas' },
            { id: 'rejected', label: 'Ditolak' },
            { id: 'all', label: 'Semua' },
          ].map((tab) => {
            const count = counts[tab.id]
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  statusFilter === tab.id ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <span>{tab.label}</span>
                {typeof count === 'number' && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                      statusFilter === tab.id ? 'bg-blue-500 text-white' : 'bg-white text-slate-600'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari invoice, klien, domain..."
            className="w-full rounded-xl border border-slate-300 py-2 pr-3 pl-9 text-xs focus:border-blue-500 focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex min-h-[30vh] items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        </div>
      ) : invoices.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Tidak ada tagihan pada filter ini.
        </div>
      ) : (
        <div className="space-y-4">
          {invoices.map((inv) => {
            const { prefix, code } = splitUniqueCode(inv.total_amount, inv.unique_code)
            const conf = inv.latest_confirmation
            const canVerify = inv.status === 'waiting_verification' || inv.status === 'pending_payment'

            return (
              <div
                key={inv.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:flex-row lg:items-center"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-base font-extrabold text-slate-900">{inv.invoice_number}</span>
                    <StatusBadge status={inv.status} customLabel={inv.status_label} />
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600 uppercase">
                      {inv.order?.order_type === 'renewal' ? 'Perpanjangan' : 'Pesanan Baru'}
                    </span>
                  </div>

                  <p className="text-sm font-semibold text-slate-800">
                    {inv.user?.name}{' '}
                    <span className="font-normal text-slate-500">
                      ({inv.user?.email} • +{inv.user?.phone || '-'})
                    </span>
                  </p>

                  <div className="flex flex-wrap gap-2 text-xs text-slate-600">
                    {(inv.order?.items || []).map((item) => (
                      <span key={item.id} className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1">
                        {item.item_name}: <strong className="font-mono">{item.domain_name}</strong> ({item.duration_years} thn)
                      </span>
                    ))}
                  </div>

                  {conf && (
                    <div className="flex flex-wrap items-center gap-3 rounded-xl bg-blue-50/70 px-3 py-2 text-xs text-blue-900">
                      <span>
                        Pengirim: <strong>{conf.sender_name || '-'}</strong> ({conf.payment_channel || '-'})
                      </span>
                      {conf.client_notes && <span>• Catatan: "{conf.client_notes}"</span>}
                      {conf.proof_image_url && (
                        <button
                          type="button"
                          onClick={() => setProofPreviewUrl(conf.proof_image_url)}
                          className="inline-flex items-center gap-1 font-bold text-blue-700 underline"
                        >
                          Lihat Bukti Transfer <ExternalLink className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex flex-col items-start gap-3 lg:items-end">
                  <div className="lg:text-right">
                    <p className="text-[11px] font-semibold text-slate-500 uppercase">Nominal Mutasi QRIS</p>
                    <p className="font-mono text-xl font-extrabold text-slate-900">
                      {prefix}
                      {code && <span className="rounded bg-amber-200 px-1 text-amber-950">{code}</span>}
                    </p>
                    <p className="text-[11px] text-slate-400">Dibuat {formatDateTime(inv.created_at)}</p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {canVerify && (
                      <button
                        type="button"
                        onClick={() => openApproveModal(inv)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Setujui & Aktifkan
                      </button>
                    )}

                    {inv.status === 'waiting_verification' && (
                      <button
                        type="button"
                        onClick={() => {
                          setRejectTarget(inv)
                          setRejectReason('')
                          setActionError('')
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
                      >
                        <XCircle className="h-4 w-4" />
                        Tolak
                      </button>
                    )}

                    {inv.status === 'paid' && (
                      <button
                        type="button"
                        onClick={() =>
                          downloadAuthorizedPdf(`/admin/invoices/${inv.id}/pdf`, `Invoice-${inv.invoice_number}.pdf`)
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Unduh PDF
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Approve Modal */}
      {approveTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/60 p-4">
          <div className="my-8 w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-extrabold text-slate-900">Setujui Pembayaran & Aktifkan Layanan</h3>
            <p className="mt-1 text-xs text-slate-600">
              Invoice <span className="font-mono font-bold">{approveTarget.invoice_number}</span> • Total{' '}
              <span className="font-mono font-bold text-emerald-700">{formatRupiah(approveTarget.total_amount)}</span>
            </p>

            {actionError && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                {actionError}
              </div>
            )}

            <form onSubmit={handleApproveSubmit} className="mt-4 space-y-4">
              {(approveTarget.order?.items || []).map((item) => {
                const svc = serviceInputs[item.client_service_id] || {}
                const detail = serviceDetails[item.client_service_id] || {}
                const isRenewal = approveTarget.order?.order_type === 'renewal'

                return (
                  <div key={item.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-sm font-bold text-slate-900">
                      {item.item_name} — <span className="font-mono text-blue-600">{item.domain_name}</span>
                    </p>
                    <p className="text-xs text-slate-500">Durasi: {item.duration_years} Tahun</p>

                    {isRenewal && detail.expired_at && (
                      <p className="mt-1.5 rounded-lg bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-800">
                        Masa aktif saat ini berakhir {formatDate(detail.expired_at)} → Otomatis diperpanjang ke{' '}
                        <strong>{formatDate(detail.projected_expired_at)}</strong>
                      </p>
                    )}

                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      {!isRenewal && (
                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-slate-600">Tanggal Mulai</label>
                          <input
                            type="date"
                            value={svc.started_at || ''}
                            onChange={(e) =>
                              setServiceInputs((prev) => ({
                                ...prev,
                                [item.client_service_id]: { ...svc, started_at: e.target.value },
                              }))
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                          />
                        </div>
                      )}
                      <div>
                        <label className="mb-1 block text-[11px] font-bold text-slate-600">
                          Tanggal Kedaluwarsa {isRenewal ? '(Terhitung Otomatis / Bisa Diubah)' : ''}
                        </label>
                        <input
                          type="date"
                          value={svc.expired_at || ''}
                          onChange={(e) =>
                            setServiceInputs((prev) => ({
                              ...prev,
                              [item.client_service_id]: { ...svc, expired_at: e.target.value },
                            }))
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                        />
                      </div>
                    </div>

                    <div className="mt-3">
                      <label className="mb-1 block text-[11px] font-bold text-slate-600">
                        Catatan Internal Admin (Khusus Admin, tidak tampil ke klien)
                      </label>
                      <input
                        type="text"
                        placeholder="Misal: Registrar Namecheap #NC-02, VPS Biznet node JKT"
                        value={svc.internal_notes || ''}
                        onChange={(e) =>
                          setServiceInputs((prev) => ({
                            ...prev,
                            [item.client_service_id]: { ...svc, internal_notes: e.target.value },
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  </div>
                )
              })}

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Catatan Verifikasi (Opsional)</label>
                <input
                  type="text"
                  value={approveNotes}
                  onChange={(e) => setApproveNotes(e.target.value)}
                  placeholder="Contoh: Mutasi QRIS masuk pukul 15:10 WIB"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setApproveTarget(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {submitting ? 'Memproses...' : 'Konfirmasi Lunas & Aktifkan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-extrabold text-slate-900">Tolak Konfirmasi Pembayaran</h3>
            <p className="mt-1 text-xs text-slate-500">
              Invoice <span className="font-mono font-bold">{rejectTarget.invoice_number}</span>
            </p>

            {actionError && (
              <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                {actionError}
              </div>
            )}

            <form onSubmit={handleRejectSubmit} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Alasan Penolakan *</label>
                <textarea
                  required
                  minLength={5}
                  rows={3}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Contoh: Mutasi tidak ditemukan atau nominal tidak sesuai kode unik."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60"
                >
                  {submitting ? 'Memproses...' : 'Tolak Pembayaran'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Proof Image Modal */}
      {proofPreviewUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 p-4"
          onClick={() => setProofPreviewUrl('')}
        >
          <div className="max-w-lg overflow-hidden rounded-2xl bg-white p-3" onClick={(e) => e.stopPropagation()}>
            <img src={proofPreviewUrl} alt="Bukti Transfer" className="max-h-[75vh] w-full rounded-xl object-contain" />
            <button
              type="button"
              onClick={() => setProofPreviewUrl('')}
              className="mt-3 w-full rounded-xl bg-slate-900 py-2 text-xs font-bold text-white"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
