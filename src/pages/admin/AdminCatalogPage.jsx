import { useCallback, useEffect, useState } from 'react'
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Edit3,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import api from '../../lib/api'
import { formatRupiah, getErrorMessage } from '../../lib/format'

export default function AdminCatalogPage() {
  const [tab, setTab] = useState('hosting')
  const [plans, setPlans] = useState([])
  const [tlds, setTlds] = useState([])
  const [loading, setLoading] = useState(true)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all') // 'all' | 'active' | 'inactive'
  const [banner, setBanner] = useState({ type: '', text: '' })

  const [planModal, setPlanModal] = useState(null)
  const [tldModal, setTldModal] = useState(null)
  const [modalError, setModalError] = useState('')
  const [saving, setSaving] = useState(false)

  const fetchCatalog = useCallback(
    () => Promise.all([api.get('/admin/hosting-plans'), api.get('/admin/tlds')]),
    []
  )

  const loadCatalog = async () => {
    try {
      const [pRes, tRes] = await fetchCatalog()
      setPlans(pRes.data.plans || [])
      setTlds(tRes.data.tlds || [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    fetchCatalog()
      .then(([pRes, tRes]) => {
        if (!active) return
        setPlans(pRes.data.plans || [])
        setTlds(tRes.data.tlds || [])
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [fetchCatalog])

  const showSuccess = (text) => {
    setBanner({ type: 'success', text })
    setTimeout(() => setBanner({ type: '', text: '' }), 4000)
  }

  const showError = (text) => {
    setBanner({ type: 'error', text })
  }

  const openNewPlan = () => {
    setModalError('')
    setPlanModal({
      id: null,
      name: '',
      slug: '',
      tagline: '',
      description: '',
      features: ['Kapasitas 10 GB NVMe SSD', 'Gratis Sertifikat SSL HTTPS', 'Backup Otomatis'],
      price_yearly: 300000,
      renewal_price_yearly: 325000,
      discount_2y_percent: 10,
      discount_3y_percent: 15,
      is_featured: false,
      is_active: true,
      sort_order: plans.length + 1,
    })
  }

  const openEditPlan = (plan) => {
    setModalError('')
    setPlanModal({
      ...plan,
      features: Array.isArray(plan.features) && plan.features.length > 0 ? [...plan.features] : [''],
    })
  }

  const updatePlanFeature = (index, value) => {
    setPlanModal((prev) => {
      const next = [...prev.features]
      next[index] = value
      return { ...prev, features: next }
    })
  }

  const movePlanFeature = (index, dir) => {
    setPlanModal((prev) => {
      const next = [...prev.features]
      const target = index + dir
      if (target < 0 || target >= next.length) return prev
      ;[next[index], next[target]] = [next[target], next[index]]
      return { ...prev, features: next }
    })
  }

  const handleSavePlan = async (e) => {
    e.preventDefault()
    setModalError('')
    const cleanFeatures = (planModal.features || []).map((f) => f.trim()).filter(Boolean)
    if (cleanFeatures.length === 0) {
      setModalError('Tambahkan minimal satu fitur paket hosting.')
      return
    }

    setSaving(true)
    try {
      const payload = {
        name: planModal.name,
        ...(planModal.slug ? { slug: planModal.slug } : {}),
        tagline: planModal.tagline || null,
        description: planModal.description || null,
        features: cleanFeatures,
        price_yearly: Number(planModal.price_yearly),
        renewal_price_yearly: Number(planModal.renewal_price_yearly),
        discount_2y_percent: Number(planModal.discount_2y_percent || 0),
        discount_3y_percent: Number(planModal.discount_3y_percent || 0),
        is_featured: Boolean(planModal.is_featured),
        is_active: Boolean(planModal.is_active),
        sort_order: Number(planModal.sort_order || 0),
      }
      if (planModal.id) {
        await api.put(`/admin/hosting-plans/${planModal.id}`, payload)
        showSuccess(`Paket "${planModal.name}" berhasil diperbarui.`)
      } else {
        await api.post('/admin/hosting-plans', payload)
        showSuccess(`Paket "${planModal.name}" berhasil ditambahkan.`)
      }
      setPlanModal(null)
      await loadCatalog()
    } catch (err) {
      setModalError(getErrorMessage(err, 'Gagal menyimpan paket hosting.'))
    } finally {
      setSaving(false)
    }
  }

  const handleTogglePlanField = async (plan, field) => {
    try {
      await api.put(`/admin/hosting-plans/${plan.id}`, {
        [field]: !plan[field],
      })
      await loadCatalog()
    } catch (err) {
      showError(getErrorMessage(err))
    }
  }

  const handleDeletePlan = async (plan) => {
    if (!window.confirm(`Hapus paket hosting "${plan.name}"?`)) return
    try {
      await api.delete(`/admin/hosting-plans/${plan.id}`)
      showSuccess(`Paket "${plan.name}" telah dihapus.`)
      await loadCatalog()
    } catch (err) {
      showError(getErrorMessage(err, 'Paket tidak dapat dihapus.'))
    }
  }

  const openNewTld = () => {
    setModalError('')
    setTldModal({
      id: null,
      tld: '',
      register_price: 150000,
      renewal_price: 165000,
      min_years: 1,
      max_years: 3,
      is_popular: false,
      is_active: true,
      sort_order: tlds.length + 1,
    })
  }

  const handleSaveTld = async (e) => {
    e.preventDefault()
    setModalError('')
    setSaving(true)
    try {
      const payload = {
        tld: tldModal.tld,
        register_price: Number(tldModal.register_price),
        renewal_price: Number(tldModal.renewal_price),
        min_years: Number(tldModal.min_years || 1),
        max_years: Number(tldModal.max_years || 3),
        is_popular: Boolean(tldModal.is_popular),
        is_active: Boolean(tldModal.is_active),
        sort_order: Number(tldModal.sort_order || 0),
      }
      if (tldModal.id) {
        await api.put(`/admin/tlds/${tldModal.id}`, payload)
        showSuccess(`Ekstensi ${tldModal.tld} berhasil diperbarui.`)
      } else {
        await api.post('/admin/tlds', payload)
        showSuccess(`Ekstensi ${tldModal.tld} berhasil ditambahkan.`)
      }
      setTldModal(null)
      await loadCatalog()
    } catch (err) {
      setModalError(getErrorMessage(err, 'Gagal menyimpan ekstensi domain.'))
    } finally {
      setSaving(false)
    }
  }

  const handleToggleTldField = async (tld, field) => {
    try {
      await api.put(`/admin/tlds/${tld.id}`, {
        [field]: !tld[field],
      })
      await loadCatalog()
    } catch (err) {
      showError(getErrorMessage(err))
    }
  }

  const handleDeleteTld = async (tld) => {
    if (!window.confirm(`Hapus ekstensi "${tld.tld}"?`)) return
    try {
      await api.delete(`/admin/tlds/${tld.id}`)
      showSuccess(`Ekstensi ${tld.tld} telah dihapus.`)
      await loadCatalog()
    } catch (err) {
      showError(getErrorMessage(err, 'Ekstensi tidak dapat dihapus.'))
    }
  }

  const filteredPlans = plans.filter((p) => {
    const matchStatus =
      statusFilter === 'all' || (statusFilter === 'active' ? p.is_active : !p.is_active)
    const q = search.trim().toLowerCase()
    const matchSearch = !q || p.name.toLowerCase().includes(q) || (p.tagline || '').toLowerCase().includes(q)
    return matchStatus && matchSearch
  })

  const filteredTlds = tlds.filter((t) => {
    const matchStatus =
      statusFilter === 'all' || (statusFilter === 'active' ? t.is_active : !t.is_active)
    const q = search.trim().toLowerCase()
    const matchSearch = !q || t.tld.toLowerCase().includes(q)
    return matchStatus && matchSearch
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Katalog Paket Hosting & TLD Domain</h1>
          <p className="mt-1 text-sm text-slate-500">
            Atur harga pendaftaran baru, perpanjangan, diskon multi-tahun, urutan tampilan, dan status aktif storefront.
          </p>
        </div>

        <button
          type="button"
          onClick={tab === 'hosting' ? openNewPlan : openNewTld}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          {tab === 'hosting' ? 'Tambah Paket Hosting' : 'Tambah Ekstensi TLD'}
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

      {/* Tabs + Search/Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setTab('hosting')}
              className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${
                tab === 'hosting' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Paket Hosting ({plans.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('tlds')}
              className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${
                tab === 'tlds' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Ekstensi Domain / TLD ({tlds.length})
            </button>
          </div>

          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5 text-xs font-bold">
            {[
              { id: 'all', label: 'Semua' },
              { id: 'active', label: 'Aktif' },
              { id: 'inactive', label: 'Arsip' },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStatusFilter(s.id)}
                className={`rounded-lg px-2.5 py-1.5 ${
                  statusFilter === s.id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tab === 'hosting' ? 'Cari paket hosting...' : 'Cari ekstensi (.com, .id)...'}
            className="w-full rounded-xl border border-slate-300 py-2 pr-3 pl-9 text-xs focus:border-blue-500 focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex min-h-[30vh] items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        </div>
      ) : tab === 'hosting' ? (
        filteredPlans.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Tidak ada paket hosting sesuai pencarian/filter.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {filteredPlans.map((p) => (
              <div
                key={p.id}
                className={`flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-xs ${
                  p.is_featured ? 'border-blue-400 ring-1 ring-blue-400/30' : 'border-slate-200'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-extrabold text-slate-900">{p.name}</h2>
                      <p className="font-mono text-[11px] text-slate-400">
                        /{p.slug} • Urutan #{p.sort_order}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <button
                        type="button"
                        onClick={() => handleTogglePlanField(p, 'is_active')}
                        title="Klik untuk aktifkan / arsipkan"
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold transition ${
                          p.is_active
                            ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                            : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                        }`}
                      >
                        {p.is_active ? 'Aktif' : 'Arsip'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTogglePlanField(p, 'is_featured')}
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold transition ${
                          p.is_featured
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-slate-100 text-slate-400 hover:text-slate-700'
                        }`}
                      >
                        <Sparkles className="h-2.5 w-2.5" />
                        {p.is_featured ? 'Best Seller' : 'Reguler'}
                      </button>
                    </div>
                  </div>

                  <p className="mt-2 text-xs text-slate-500">{p.tagline}</p>
                  <div className="mt-3 rounded-xl bg-slate-50 p-3">
                    <p className="font-mono text-base font-extrabold text-blue-600">
                      {formatRupiah(p.price_yearly)}/thn
                    </p>
                    <p className="text-[11px] text-slate-600">
                      Perpanjangan: {formatRupiah(p.renewal_price_yearly)}/thn
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Diskon 2th: {p.discount_2y_percent}% • 3th: {p.discount_3y_percent}%
                    </p>
                  </div>

                  <ul className="mt-3 space-y-1 text-xs text-slate-600">
                    {(p.features || []).map((f, i) => (
                      <li key={i}>• {f}</li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
                  <p className="text-[11px] font-medium text-slate-500">
                    Digunakan oleh <strong>{p.client_services_count ?? 0}</strong> layanan klien
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => openEditPlan(p)}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-300 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePlan(p)}
                      disabled={(p.client_services_count ?? 0) > 0}
                      title={
                        (p.client_services_count ?? 0) > 0
                          ? 'Paket sudah dipakai klien — arsipkan saja.'
                          : 'Hapus paket'
                      }
                      className="inline-flex items-center justify-center rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3.5">Ekstensi</th>
                  <th className="px-5 py-3.5">Daftar Baru</th>
                  <th className="px-5 py-3.5">Perpanjangan</th>
                  <th className="px-5 py-3.5">Durasi & Layanan</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTlds.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-8 text-center text-sm text-slate-500">
                      Tidak ada ekstensi TLD ditemukan.
                    </td>
                  </tr>
                ) : (
                  filteredTlds.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <span className="font-mono font-bold text-slate-900">{t.tld}</span>
                        <span className="ml-2 text-[11px] text-slate-400">#{t.sort_order}</span>
                        <button
                          type="button"
                          onClick={() => handleToggleTldField(t, 'is_popular')}
                          className={`ml-2 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            t.is_popular ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-400'
                          }`}
                        >
                          {t.is_popular ? 'Populer' : 'Biasa'}
                        </button>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs font-bold text-slate-900">
                        {formatRupiah(t.register_price)}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-600">
                        {formatRupiah(t.renewal_price)}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        {t.min_years}–{t.max_years} thn • {t.client_services_count ?? 0} layanan
                      </td>
                      <td className="px-5 py-3.5 text-xs">
                        <button
                          type="button"
                          onClick={() => handleToggleTldField(t, 'is_active')}
                          className={`rounded-full px-2.5 py-0.5 font-bold ${
                            t.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {t.is_active ? 'Aktif' : 'Nonaktif'}
                        </button>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setModalError('')
                              setTldModal({ ...t })
                            }}
                            className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteTld(t)}
                            disabled={(t.client_services_count ?? 0) > 0}
                            title={
                              (t.client_services_count ?? 0) > 0
                                ? 'Sudah digunakan oleh layanan klien — nonaktifkan saja.'
                                : 'Hapus TLD'
                            }
                            className="rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-bold text-rose-600 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Hosting Plan Modal */}
      {planModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/60 p-4">
          <div className="my-8 w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-extrabold text-slate-900">
              {planModal.id ? 'Edit Paket Hosting' : 'Tambah Paket Hosting'}
            </h3>

            {modalError && (
              <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                {modalError}
              </div>
            )}

            <form onSubmit={handleSavePlan} className="mt-4 space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Nama Paket *</label>
                  <input
                    type="text"
                    required
                    value={planModal.name}
                    onChange={(e) => setPlanModal({ ...planModal, name: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Slug URL (Opsional)</label>
                  <input
                    type="text"
                    placeholder="otomatis-dari-nama"
                    value={planModal.slug || ''}
                    onChange={(e) => setPlanModal({ ...planModal, slug: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Urutan Tampil</label>
                  <input
                    type="number"
                    value={planModal.sort_order ?? 0}
                    onChange={(e) => setPlanModal({ ...planModal, sort_order: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Tagline Singkat</label>
                  <input
                    type="text"
                    value={planModal.tagline || ''}
                    onChange={(e) => setPlanModal({ ...planModal, tagline: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Deskripsi Ringkas</label>
                  <input
                    type="text"
                    value={planModal.description || ''}
                    onChange={(e) => setPlanModal({ ...planModal, description: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Harga 1 Tahun (IDR)</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={planModal.price_yearly}
                    onChange={(e) => setPlanModal({ ...planModal, price_yearly: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Perpanjangan / Thn</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={planModal.renewal_price_yearly}
                    onChange={(e) => setPlanModal({ ...planModal, renewal_price_yearly: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Diskon 2 Thn (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={80}
                    value={planModal.discount_2y_percent}
                    onChange={(e) => setPlanModal({ ...planModal, discount_2y_percent: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Diskon 3 Thn (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={80}
                    value={planModal.discount_3y_percent}
                    onChange={(e) => setPlanModal({ ...planModal, discount_3y_percent: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {/* Dynamic Feature List Builder */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">
                    Daftar Fitur Ramah Klien Awam *
                  </label>
                  <button
                    type="button"
                    onClick={() => setPlanModal((prev) => ({ ...prev, features: [...prev.features, ''] }))}
                    className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700 hover:bg-blue-100"
                  >
                    <Plus className="h-3 w-3" /> Tambah Fitur
                  </button>
                </div>
                <div className="max-h-48 space-y-2 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-3">
                  {(planModal.features || []).map((feat, idx) => (
                    <div key={idx} className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={feat}
                        onChange={(e) => updatePlanFeature(idx, e.target.value)}
                        placeholder={`Fitur #${idx + 1}`}
                        className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => movePlanFeature(idx, -1)}
                        disabled={idx === 0}
                        className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => movePlanFeature(idx, 1)}
                        disabled={idx === planModal.features.length - 1}
                        className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPlanModal((prev) => ({
                            ...prev,
                            features: prev.features.filter((_, i) => i !== idx),
                          }))
                        }
                        disabled={planModal.features.length <= 1}
                        className="rounded-lg border border-rose-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50 disabled:opacity-30"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-4 text-xs font-semibold">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={Boolean(planModal.is_featured)}
                    onChange={(e) => setPlanModal({ ...planModal, is_featured: e.target.checked })}
                  />
                  Tandai Best Seller
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={Boolean(planModal.is_active)}
                    onChange={(e) => setPlanModal({ ...planModal, is_active: e.target.checked })}
                  />
                  Aktif di Storefront
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPlanModal(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Paket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TLD Modal */}
      {tldModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-extrabold text-slate-900">
              {tldModal.id ? 'Edit Ekstensi Domain' : 'Tambah Ekstensi Domain'}
            </h3>

            {modalError && (
              <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                {modalError}
              </div>
            )}

            <form onSubmit={handleSaveTld} className="mt-4 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Ekstensi (.com, .id) *</label>
                  <input
                    type="text"
                    required
                    value={tldModal.tld}
                    onChange={(e) => setTldModal({ ...tldModal, tld: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Urutan Tampil</label>
                  <input
                    type="number"
                    value={tldModal.sort_order ?? 0}
                    onChange={(e) => setTldModal({ ...tldModal, sort_order: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Harga Daftar (IDR)</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={tldModal.register_price}
                    onChange={(e) => setTldModal({ ...tldModal, register_price: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Harga Perpanjangan (IDR)</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={tldModal.renewal_price}
                    onChange={(e) => setTldModal({ ...tldModal, renewal_price: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Min Tahun</label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={tldModal.min_years ?? 1}
                    onChange={(e) => setTldModal({ ...tldModal, min_years: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Maks Tahun</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={tldModal.max_years ?? 3}
                    onChange={(e) => setTldModal({ ...tldModal, max_years: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex gap-4 text-xs font-semibold">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={Boolean(tldModal.is_popular)}
                    onChange={(e) => setTldModal({ ...tldModal, is_popular: e.target.checked })}
                  />
                  TLD Populer
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={Boolean(tldModal.is_active)}
                    onChange={(e) => setTldModal({ ...tldModal, is_active: e.target.checked })}
                  />
                  Aktif
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTldModal(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {saving ? 'Menyimpan...' : 'Simpan TLD'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
