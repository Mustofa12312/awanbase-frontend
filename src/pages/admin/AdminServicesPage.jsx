import { useCallback, useEffect, useState } from 'react'
import { Edit3, Loader2, Lock, MessageCircle, Search } from 'lucide-react'
import api from '../../lib/api'
import { formatDate, formatRupiah, getErrorMessage } from '../../lib/format'
import StatusBadge from '../../components/StatusBadge'

export default function AdminServicesPage() {
  const [services, setServices] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState(null)
  const [editForm, setEditForm] = useState({})
  const [saving, setSaving] = useState(false)
  const [sendingWaId, setSendingWaId] = useState(null)

  const loadServices = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get('/admin/services', {
        params: {
          status: statusFilter,
          ...(search.trim() ? { search: search.trim() } : {}),
        },
      })
      setServices(res.data.services || [])
    } finally {
      setLoading(false)
    }
  }, [statusFilter, search])

  useEffect(() => {
    loadServices()
  }, [loadServices])

  const openEdit = (svc) => {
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
      await loadServices()
    } catch (err) {
      alert(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const handleSendWa = async (serviceId) => {
    setSendingWaId(serviceId)
    try {
      const res = await api.post(`/admin/services/${serviceId}/whatsapp-reminder`, {
        create_renewal_invoice: true,
      })
      window.open(res.data.whatsapp_url, '_blank', 'noopener,noreferrer')
      await loadServices()
    } catch (err) {
      alert(getErrorMessage(err))
    } finally {
      setSendingWaId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Manajemen Layanan & Pelanggan</h1>
        <p className="mt-1 text-sm text-slate-500">
          Kelola catatan teknis internal (tersembunyi dari klien), ubah status/masa aktif, dan kirim pengingat WhatsApp.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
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
      ) : (
        <div className="space-y-3">
          {services.map((svc) => (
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
                  <strong>{formatDate(svc.expired_at)}</strong> • Renewal:{' '}
                  <strong className="font-mono">{formatRupiah(svc.renewal_price)}/thn</strong>
                </p>
                {svc.internal_notes && (
                  <p className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1 text-xs text-amber-900">
                    <Lock className="h-3 w-3 shrink-0" />
                    <span>Catatan Internal: {svc.internal_notes}</span>
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {['active', 'expired', 'suspended'].includes(svc.status) && (
                  <button
                    type="button"
                    disabled={sendingWaId === svc.id}
                    onClick={() => handleSendWa(svc.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100 disabled:opacity-60"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    {sendingWaId === svc.id ? 'Membuka WA...' : 'Pengingat WA'}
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
          ))}
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-extrabold text-slate-900">Kelola Layanan</h3>
            <p className="font-mono text-sm font-bold text-blue-600">{editing.domain_name}</p>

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
    </div>
  )
}
