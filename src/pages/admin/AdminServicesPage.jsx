import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  BellRing,
  CheckCircle2,
  Copy,
  Edit3,
  ExternalLink,
  Loader2,
  Lock,
  Mail,
  MessageCircle,
  Search,
  X,
} from 'lucide-react'
import api from '../../lib/api'
import { formatDate, formatDateTime, formatRupiah, getErrorMessage } from '../../lib/format'
import StatusBadge from '../../components/StatusBadge'

export default function AdminServicesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const userIdFilter = searchParams.get('user_id') || ''
  const [services, setServices] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [banner, setBanner] = useState({ type: '', text: '' })

  const [editing, setEditing] = useState(null)
  const [editForm, setEditForm] = useState({})
  const [editError, setEditError] = useState('')
  const [saving, setSaving] = useState(false)

  const [runningReminders, setRunningReminders] = useState(false)
  const [waModal, setWaModal] = useState(null) // { service, duration_years, result }
  const [sendingWa, setSendingWa] = useState(false)
  const [copiedWa, setCopiedWa] = useState(false)

  const fetchServices = useCallback(() => {
    return api.get('/admin/services', {
      params: {
        status: statusFilter,
        type: typeFilter,
        ...(userIdFilter ? { user_id: userIdFilter } : {}),
        ...(search.trim() ? { search: search.trim() } : {}),
      },
    })
  }, [statusFilter, typeFilter, userIdFilter, search])

  const loadServices = async () => {
    try {
      const res = await fetchServices()
      setServices(res.data.services || [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    fetchServices()
      .then((res) => {
        if (active) setServices(res.data.services || [])
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [fetchServices])

  const openEdit = (svc) => {
    setEditError('')
    setEditing(svc)
    setEditForm({
      status: svc.status,
      started_at: svc.started_at || '',
      expired_at: svc.expired_at || '',
      renewal_price: svc.renewal_price,
      internal_notes: svc.internal_notes || '',
    })
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!editing) return
    setEditError('')
    setSaving(true)
    try {
      await api.put(`/admin/services/${editing.id}`, {
        status: editForm.status,
        started_at: editForm.started_at || null,
        expired_at: editForm.expired_at || null,
        renewal_price: Number(editForm.renewal_price),
        internal_notes: editForm.internal_notes || null,
      })
      setEditing(null)
      setBanner({ type: 'success', text: `Layanan ${editing.domain_name} berhasil diperbarui.` })
      await loadServices()
    } catch (err) {
      setEditError(getErrorMessage(err, 'Gagal memperbarui layanan.'))
    } finally {
      setSaving(false)
    }
  }

  const handleRunReminders = async () => {
    setRunningReminders(true)
    setBanner({ type: '', text: '' })
    try {
      const res = await api.post('/admin/services/run-reminders')
      setBanner({
        type: 'success',
        text: `${res.data.message} (${res.data.expire_summary} • ${res.data.reminder_summary})`,
      })
      await loadServices()
    } catch (err) {
      setBanner({ type: 'error', text: getErrorMessage(err, 'Gagal menjalankan pemeriksaan pengingat.') })
    } finally {
      setRunningReminders(false)
    }
  }

  const openWaReminderModal = async (svc, years = 1) => {
    setSendingWa(true)
    setCopiedWa(false)
    try {
      const res = await api.post(`/admin/services/${svc.id}/whatsapp-reminder`, {
        create_renewal_invoice: true,
        duration_years: years,
      })
      setWaModal({ service: svc, duration_years: years, result: res.data })
      await loadServices()
    } catch (err) {
      setBanner({ type: 'error', text: getErrorMessage(err, 'Gagal menyiapkan pengingat WhatsApp.') })
    } finally {
      setSendingWa(false)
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Manajemen Layanan & Pelanggan</h1>
          <p className="mt-1 text-sm text-slate-500">
            Kelola catatan teknis internal, ubah masa aktif, jalankan pengingat email otomatis, dan kirim pengingat WhatsApp.
          </p>
        </div>

        <button
          type="button"
          disabled={runningReminders}
          onClick={handleRunReminders}
          className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-bold text-blue-700 transition hover:bg-blue-100 disabled:opacity-60"
        >
          {runningReminders ? <Loader2 className="h-4 w-4 animate-spin" /> : <BellRing className="h-4 w-4" />}
          {runningReminders ? 'Memproses Pengingat...' : 'Cek & Kirim Email Pengingat Sekarang'}
        </button>
      </div>

      {banner.text && (
        <div
          className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-xs font-bold ${
            banner.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          <span className="flex items-center gap-2">
            {banner.type === 'error' ? <AlertCircle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
            {banner.text}
          </span>
          <button type="button" onClick={() => setBanner({ type: '', text: '' })}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: 'Semua' },
              { id: 'active', label: 'Aktif' },
              { id: 'expiring_soon', label: 'Hampir Habis' },
              { id: 'waiting_verification', label: 'Verifikasi' },
              { id: 'pending_payment', label: 'Pending' },
              { id: 'suspended', label: 'Ditangguhkan' },
              { id: 'expired', label: 'Kedaluwarsa' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  statusFilter === tab.id ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700"
          >
            <option value="all">Semua Tipe</option>
            <option value="domain">Domain Saja</option>
            <option value="hosting">Hosting Saja</option>
          </select>

          {userIdFilter && (
            <button
              type="button"
              onClick={() => {
                searchParams.delete('user_id')
                setSearchParams(searchParams)
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700"
            >
              Filter Klien #{userIdFilter} <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari domain atau klien..."
            className="w-full rounded-xl border border-slate-300 py-2 pr-3 pl-9 text-xs focus:border-blue-500 focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex min-h-[30vh] items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        </div>
      ) : services.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Tidak ada layanan ditemukan untuk filter ini.
        </div>
      ) : (
        <div className="space-y-3">
          {services.map((svc) => {
            const logs = svc.reminder_logs || []
            return (
              <div
                key={svc.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:flex-row lg:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-base font-extrabold text-slate-900">{svc.domain_name}</span>
                    <StatusBadge status={svc.display_status} />
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600 uppercase">
                      {svc.service_type === 'domain'
                        ? `Domain ${svc.domain_tld?.tld || ''}`
                        : `Hosting ${svc.hosting_plan?.name || ''}`}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">
                    Klien: <strong>{svc.user?.name}</strong> ({svc.user?.email} • +{svc.user?.phone || '-'})
                  </p>
                  <p className="text-xs text-slate-500">
                    Mulai: <strong>{formatDate(svc.started_at)}</strong> • Berakhir:{' '}
                    <strong>{formatDate(svc.expired_at)}</strong>
                    {svc.days_remaining !== null && ` (${svc.days_remaining >= 0 ? `sisa ${svc.days_remaining} hari` : `lewat ${Math.abs(svc.days_remaining)} hari`})`}
                    {' • '}Renewal: <strong className="font-mono">{formatRupiah(svc.renewal_price)}/thn</strong>
                  </p>

                  <div className="flex flex-wrap gap-2">
                    {svc.internal_notes && (
                      <p className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1 text-xs text-amber-900">
                        <Lock className="h-3 w-3 shrink-0" />
                        <span>Catatan Internal: {svc.internal_notes}</span>
                      </p>
                    )}

                    {logs.length > 0 && (
                      <p className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                        <Mail className="h-3 w-3 shrink-0 text-blue-600" />
                        <span>
                          {logs.length}x Pengingat ({logs[0].channel === 'email' ? `Email ${logs[0].stage}` : 'WA Manual'}{' '}
                          terakhir {formatDateTime(logs[0].sent_at)})
                        </span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {['active', 'expired', 'suspended'].includes(svc.status) && (
                    <button
                      type="button"
                      disabled={sendingWa}
                      onClick={() => openWaReminderModal(svc, svc.billing_cycle_years || 1)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100 disabled:opacity-60"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      {sendingWa ? 'Menyiapkan...' : 'Pengingat WA'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openEdit(svc)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Kelola / Catatan
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Edit Service & Reminder History Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/60 p-4">
          <div className="my-8 w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-extrabold text-slate-900">Kelola Layanan</h3>
            <p className="font-mono text-sm font-bold text-blue-600">{editing.domain_name}</p>

            {editError && (
              <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                {editError}
              </div>
            )}

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Status</label>
                  <select
                    value={editForm.status}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="pending_payment">pending_payment</option>
                    <option value="waiting_verification">waiting_verification</option>
                    <option value="active">active</option>
                    <option value="suspended">suspended</option>
                    <option value="expired">expired</option>
                    <option value="cancelled">cancelled</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Harga Perpanjangan (IDR)</label>
                  <input
                    type="number"
                    min={0}
                    value={editForm.renewal_price}
                    onChange={(e) => setEditForm({ ...editForm, renewal_price: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Tanggal Mulai</label>
                  <input
                    type="date"
                    value={editForm.started_at}
                    onChange={(e) => setEditForm({ ...editForm, started_at: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Tanggal Berakhir</label>
                  <input
                    type="date"
                    value={editForm.expired_at}
                    onChange={(e) => setEditForm({ ...editForm, expired_at: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Catatan Internal (Khusus Admin — tersembunyi dari klien)
                </label>
                <textarea
                  rows={3}
                  value={editForm.internal_notes}
                  onChange={(e) => setEditForm({ ...editForm, internal_notes: e.target.value })}
                  placeholder="Catatan registrar, VPS, panel hosting, dll."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              {(editing.reminder_logs || []).length > 0 && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Riwayat Pengingat</label>
                  <div className="max-h-32 space-y-1.5 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                    {editing.reminder_logs.map((log) => (
                      <div key={log.id} className="flex items-center justify-between gap-2 text-slate-600">
                        <span>
                          <strong>{log.channel === 'email' ? 'Email Otomatis' : 'WhatsApp Manual'}</strong> •{' '}
                          <span className="font-mono">{log.stage}</span>
                        </span>
                        <span className="text-[11px] text-slate-400">{formatDateTime(log.sent_at)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* WhatsApp Reminder Preview Modal */}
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
                Invoice Perpanjangan QRIS siap:{' '}
                <strong className="font-mono">{waModal.result.invoice.invoice_number}</strong> •{' '}
                <strong className="font-mono">{formatRupiah(waModal.result.invoice.total_amount)}</strong>
              </div>
            )}

            <div className="mt-4">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Template Pesan Otomatis</label>
              <textarea
                readOnly
                rows={7}
                value={waModal.result?.text || ''}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3 text-xs text-slate-800"
              />
            </div>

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
