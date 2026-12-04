import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  Globe,
  Loader2,
  MessageCircle,
  Search,
  ShoppingCart,
  UserPlus,
  X,
} from 'lucide-react'
import api from '../../lib/api'
import { buildWhatsappUrl, formatDate, getErrorMessage } from '../../lib/format'

export default function AdminClientsPage() {
  const [clients, setClients] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [banner, setBanner] = useState({ type: '', text: '' })

  const [modal, setModal] = useState(null) // { mode: 'create'|'edit', data: {...} }
  const [modalError, setModalError] = useState('')
  const [saving, setSaving] = useState(false)

  const fetchClients = useCallback(() => {
    return api.get('/admin/clients', {
      params: search.trim() ? { search: search.trim() } : {},
    })
  }, [search])

  const loadClients = async () => {
    try {
      const res = await fetchClients()
      setClients(res.data.clients || [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    fetchClients()
      .then((res) => {
        if (active) setClients(res.data.clients || [])
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [fetchClients])

  const openCreateModal = () => {
    setModalError('')
    setModal({
      mode: 'create',
      data: { name: '', email: '', phone: '', company_name: '', password: '' },
    })
  }

  const openEditModal = (client) => {
    setModalError('')
    setModal({
      mode: 'edit',
      id: client.id,
      data: {
        name: client.name || '',
        email: client.email || '',
        phone: client.phone || '',
        company_name: client.company_name || '',
      },
    })
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setModalError('')
    setSaving(true)
    try {
      if (modal.mode === 'create') {
        const payload = {
          name: modal.data.name,
          email: modal.data.email,
          phone: modal.data.phone,
          company_name: modal.data.company_name || null,
          ...(modal.data.password ? { password: modal.data.password } : {}),
        }
        const res = await api.post('/admin/clients', payload)
        const tempPw = res.data.temporary_password
        setBanner({
          type: 'success',
          text: tempPw
            ? `Klien ${res.data.client.name} ditambahkan. Password sementara: ${tempPw}`
            : `Klien ${res.data.client.name} berhasil ditambahkan.`,
        })
      } else {
        const res = await api.put(`/admin/clients/${modal.id}`, {
          name: modal.data.name,
          phone: modal.data.phone,
          company_name: modal.data.company_name || null,
        })
        setBanner({ type: 'success', text: `Data ${res.data.client.name} berhasil diperbarui.` })
      }
      setModal(null)
      await loadClients()
    } catch (err) {
      setModalError(getErrorMessage(err, 'Gagal menyimpan data klien.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Daftar Pelanggan</h1>
          <p className="mt-1 text-sm text-slate-500">
            Kelola kontak pelanggan, cek jumlah layanan aktif, dan buat pesanan langsung dari direktori.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-blue-700"
        >
          <UserPlus className="h-4 w-4" />
          Tambah Klien Baru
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

      <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
        <span className="text-xs font-bold text-slate-600">
          Total Pelanggan: <strong className="font-mono text-slate-900">{clients.length}</strong>
        </span>
        <div className="relative w-full sm:w-72">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, email, usaha, WA..."
            className="w-full rounded-xl border border-slate-300 py-2 pr-3 pl-9 text-xs focus:border-blue-500 focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex min-h-[30vh] items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        </div>
      ) : clients.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Tidak ada pelanggan ditemukan.
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3.5">Pelanggan / Usaha</th>
                  <th className="px-5 py-3.5">Kontak</th>
                  <th className="px-5 py-3.5">Layanan & Tagihan</th>
                  <th className="px-5 py-3.5">Terdaftar</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {clients.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <p className="font-bold text-slate-900">{c.name}</p>
                      <p className="text-xs text-slate-500">{c.company_name || 'Perorangan'}</p>
                    </td>
                    <td className="px-5 py-4 text-xs">
                      <p className="text-slate-700">{c.email}</p>
                      <p className="font-mono text-slate-500">+{c.phone || '-'}</p>
                    </td>
                    <td className="px-5 py-4 text-xs">
                      <span className="mr-2 rounded-lg bg-blue-50 px-2 py-1 font-bold text-blue-700">
                        {c.client_services_count ?? 0} Layanan
                      </span>
                      <span className="rounded-lg bg-slate-100 px-2 py-1 font-bold text-slate-600">
                        {c.invoices_count ?? 0} Invoice
                      </span>
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-500">{formatDate(c.created_at)}</td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                        <Link
                          to={`/admin/services?user_id=${c.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                        >
                          <Globe className="h-3 w-3" /> Layanan
                        </Link>
                        <Link
                          to={`/admin/orders?user_id=${c.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-[11px] font-bold text-blue-700 hover:bg-blue-100"
                        >
                          <ShoppingCart className="h-3 w-3" /> Direct Order
                        </Link>
                        {c.phone && (
                          <a
                            href={buildWhatsappUrl(c.phone, `Halo ${c.name}, kami dari tim AwanBase.`)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
                          >
                            <MessageCircle className="h-3 w-3" /> WA
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditModal(c)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                        >
                          <Edit3 className="h-3 w-3" /> Edit
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-extrabold text-slate-900">
              {modal.mode === 'create' ? 'Tambah Pelanggan Baru' : 'Edit Data Pelanggan'}
            </h3>

            {modalError && (
              <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                {modalError}
              </div>
            )}

            <form onSubmit={handleSave} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Nama Lengkap *</label>
                <input
                  type="text"
                  required
                  value={modal.data.name}
                  onChange={(e) => setModal({ ...modal, data: { ...modal.data, name: e.target.value } })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Email *</label>
                <input
                  type="email"
                  required
                  disabled={modal.mode === 'edit'}
                  value={modal.data.email}
                  onChange={(e) => setModal({ ...modal, data: { ...modal.data, email: e.target.value } })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100 disabled:text-slate-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">No. WhatsApp *</label>
                <input
                  type="text"
                  required
                  placeholder="081234567890"
                  value={modal.data.phone}
                  onChange={(e) => setModal({ ...modal, data: { ...modal.data, phone: e.target.value } })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Nama Usaha / Instansi</label>
                <input
                  type="text"
                  value={modal.data.company_name}
                  onChange={(e) => setModal({ ...modal, data: { ...modal.data, company_name: e.target.value } })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              {modal.mode === 'create' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Password (Opsional, kosongkan untuk auto-generate)
                  </label>
                  <input
                    type="password"
                    minLength={8}
                    value={modal.data.password}
                    onChange={(e) => setModal({ ...modal, data: { ...modal.data, password: e.target.value } })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModal(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {saving ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
