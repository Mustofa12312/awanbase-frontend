import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AlertCircle, Check, CheckCircle2, Copy, FileText, Loader2, MessageCircle, Plus, Search, UserPlus, X, XCircle } from 'lucide-react'
import api, { downloadAuthorizedPdf } from '../../lib/api'
import { buildWhatsappUrl, formatDateTime, formatRupiah, getErrorMessage } from '../../lib/format'
import StatusBadge from '../../components/StatusBadge'

export default function AdminOrdersPage() {
  const [searchParams] = useSearchParams()
  const initialUserId = searchParams.get('user_id') || ''
  const [invoices, setInvoices] = useState([])
  const [clients, setClients] = useState([])
  const [tlds, setTlds] = useState([])
  const [plans, setPlans] = useState([])
  const [loading, setLoading] = useState(true)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [banner, setBanner] = useState({ type: '', text: '' })

  const [showBuilder, setShowBuilder] = useState(Boolean(initialUserId))
  const [showNewClient, setShowNewClient] = useState(false)
  const [createdInvoice, setCreatedInvoice] = useState(null)
  const [copiedLink, setCopiedLink] = useState(false)

  const [form, setForm] = useState({
    user_id: initialUserId,
    include_domain: true,
    domain_tld_id: '',
    sld: '',
    domain_years: 1,
    include_hosting: true,
    hosting_plan_id: '',
    hosting_years: 1,
    existing_domain: '',
    notes: '',
  })

  const [clientForm, setClientForm] = useState({
    name: '',
    email: '',
    phone: '',
    company_name: '',
  })
  const [clientModalError, setClientModalError] = useState('')
  const [savingClient, setSavingClient] = useState(false)

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const [ordersRes, clientsRes, tldsRes, plansRes] = await Promise.all([
        api.get('/admin/orders'),
        api.get('/admin/clients'),
        api.get('/admin/tlds'),
        api.get('/admin/hosting-plans'),
      ])
      setInvoices(ordersRes.data.invoices || [])
      const clientList = clientsRes.data.clients || []
      const tldList = (tldsRes.data.tlds || []).filter((t) => t.is_active)
      const planList = (plansRes.data.plans || []).filter((p) => p.is_active)

      setClients(clientList)
      setTlds(tldList)
      setPlans(planList)

      setForm((prev) => ({
        ...prev,
        user_id: prev.user_id || clientList[0]?.id || '',
        domain_tld_id: prev.domain_tld_id || tldList[0]?.id || '',
        hosting_plan_id: prev.hosting_plan_id || planList[0]?.id || '',
      }))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void Promise.resolve().then(loadAll)
  }, [loadAll])

  const selectedTld = tlds.find((t) => Number(t.id) === Number(form.domain_tld_id))
  const minDomainYears = Number(selectedTld?.min_years || 1)
  const maxDomainYears = Number(selectedTld?.max_years || 3)
  const domainYearOptions = Array.from(
    { length: Math.max(1, maxDomainYears - minDomainYears + 1) },
    (_, i) => minDomainYears + i
  )

  const handleCreateClient = async (e) => {
    e.preventDefault()
    setClientModalError('')
    setSavingClient(true)
    try {
      const res = await api.post('/admin/clients', clientForm)
      const newClient = res.data.client
      const tempPw = res.data.temporary_password
      setClients((prev) => [newClient, ...prev])
      setForm((prev) => ({ ...prev, user_id: newClient.id }))
      setShowNewClient(false)
      setClientForm({ name: '', email: '', phone: '', company_name: '' })
      setBanner({
        type: 'success',
        text: tempPw
          ? `Akun klien ${newClient.name} (${newClient.email}) dibuat. Password sementara: ${tempPw}`
          : `Akun klien ${newClient.name} berhasil ditambahkan.`,
      })
    } catch (err) {
      setClientModalError(getErrorMessage(err, 'Gagal menambahkan klien baru.'))
    } finally {
      setSavingClient(false)
    }
  }

  const handleCreateDirectOrder = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const payload = {
        user_id: Number(form.user_id),
        notes: form.notes || null,
      }
      if (form.include_domain) {
        payload.domain = {
          domain_tld_id: Number(form.domain_tld_id),
          sld: form.sld.trim(),
          duration_years: Math.min(Math.max(Number(form.domain_years), minDomainYears), maxDomainYears),
        }
      }
      if (form.include_hosting) {
        payload.hosting = {
          hosting_plan_id: Number(form.hosting_plan_id),
          duration_years: Number(form.hosting_years),
          ...(form.include_domain ? {} : { domain_name: form.existing_domain.trim() }),
        }
      }

      const res = await api.post('/admin/orders/direct', payload)
      setCreatedInvoice(res.data.invoice)
      setShowBuilder(false)
      setForm((prev) => ({ ...prev, sld: '', existing_domain: '', notes: '' }))
      await loadAll()
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal membuat Direct Order.'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleCancelInvoice = async (invoiceId) => {
    if (!window.confirm('Batalkan tagihan ini?')) return
    try {
      await api.post(`/admin/invoices/${invoiceId}/cancel`)
      setBanner({ type: 'success', text: 'Tagihan dan pesanan berhasil dibatalkan.' })
      await loadAll()
    } catch (err) {
      setBanner({ type: 'error', text: getErrorMessage(err) })
    }
  }

  const copyShareUrl = async (url) => {
    try {
      await navigator.clipboard.writeText(url)
      setCopiedLink(true)
      setTimeout(() => setCopiedLink(false), 2000)
    } catch {
      // ignore
    }
  }

  const shareUrlFor = (inv) => {
    if (!inv?.order?.share_token) return null
    return `${window.location.origin}/pay/${inv.order.share_token}`
  }

  const filteredInvoices = invoices.filter((inv) => {
    const matchStatus = statusFilter === 'all' || inv.status === statusFilter
    const q = search.trim().toLowerCase()
    if (!q) return matchStatus
    const matchText =
      inv.invoice_number.toLowerCase().includes(q) ||
      (inv.user?.name || '').toLowerCase().includes(q) ||
      (inv.user?.email || '').toLowerCase().includes(q) ||
      (inv.order?.items || []).some((i) => i.domain_name.toLowerCase().includes(q))
    return matchStatus && matchText
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Pesanan & Direct Order Link</h1>
          <p className="mt-1 text-sm text-slate-500">
            Buatkan pesanan untuk klien dan kirimkan tautan QRIS langsung lewat WhatsApp.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowBuilder((prev) => !prev)
            setError('')
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          {showBuilder ? 'Tutup Form' : 'Buat Direct Order'}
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

      {/* Created Direct Link Banner */}
      {createdInvoice && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold text-emerald-700 uppercase">Direct Order Berhasil Dibuat</p>
              <p className="mt-1 font-mono text-base font-extrabold text-slate-900">
                {createdInvoice.invoice_number} • {formatRupiah(createdInvoice.total_amount)}
              </p>
              <p className="mt-1 font-mono text-xs text-slate-700">{shareUrlFor(createdInvoice)}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => copyShareUrl(shareUrlFor(createdInvoice))}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
              >
                {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedLink ? 'Tautan Disalin!' : 'Salin Tautan'}
              </button>
              <a
                href={buildWhatsappUrl(
                  createdInvoice.user?.phone,
                  `Halo ${createdInvoice.user?.name}, berikut tautan tagihan QRIS resmi untuk pesanan Anda (${createdInvoice.invoice_number}) sebesar ${formatRupiah(createdInvoice.total_amount)}:\n${shareUrlFor(createdInvoice)}`
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                Kirim ke WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Direct Order Builder */}
      {showBuilder && (
        <form onSubmit={handleCreateDirectOrder} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">Form Direct Order Klien</h2>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-64 flex-1">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Pilih Klien *</label>
              <select
                required
                value={form.user_id}
                onChange={(e) => setForm({ ...form, user_id: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.email}) {c.company_name ? `— ${c.company_name}` : ''}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => {
                setClientModalError('')
                setShowNewClient(true)
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
            >
              <UserPlus className="h-4 w-4" /> + Klien Baru
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {/* Domain block */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <label className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <input
                  type="checkbox"
                  checked={form.include_domain}
                  onChange={(e) => setForm({ ...form, include_domain: e.target.checked })}
                />
                Sertakan Registrasi Domain
              </label>

              {form.include_domain && (
                <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                  <input
                    type="text"
                    required
                    placeholder="namadomain"
                    value={form.sld}
                    onChange={(e) => setForm({ ...form, sld: e.target.value })}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs sm:col-span-1"
                  />
                  <select
                    value={form.domain_tld_id}
                    onChange={(e) => setForm({ ...form, domain_tld_id: e.target.value })}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono text-xs"
                  >
                    {tlds.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.tld} ({formatRupiah(t.register_price)})
                      </option>
                    ))}
                  </select>
                  <select
                    value={form.domain_years}
                    onChange={(e) => setForm({ ...form, domain_years: Number(e.target.value) })}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                  >
                    {domainYearOptions.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr} Tahun
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Hosting block */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <label className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <input
                  type="checkbox"
                  checked={form.include_hosting}
                  onChange={(e) => setForm({ ...form, include_hosting: e.target.checked })}
                />
                Sertakan Paket Hosting
              </label>

              {form.include_hosting && (
                <div className="mt-3 space-y-2.5">
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <select
                      value={form.hosting_plan_id}
                      onChange={(e) => setForm({ ...form, hosting_plan_id: e.target.value })}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                    >
                      {plans.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({formatRupiah(p.price_yearly)}/thn)
                        </option>
                      ))}
                    </select>
                    <select
                      value={form.hosting_years}
                      onChange={(e) => setForm({ ...form, hosting_years: Number(e.target.value) })}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                    >
                      {[1, 2, 3].map((yr) => (
                        <option key={yr} value={yr}>
                          {yr} Tahun
                        </option>
                      ))}
                    </select>
                  </div>
                  {!form.include_domain && (
                    <input
                      type="text"
                      required
                      placeholder="Domain yang sudah ada (misal: tokoanda.com)"
                      value={form.existing_domain}
                      onChange={(e) => setForm({ ...form, existing_domain: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs"
                    />
                  )}
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Catatan Pesanan (Opsional)</label>
            <input
              type="text"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Contoh: Pesanan konsultasi WA"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || (!form.include_domain && !form.include_hosting)}
            className="rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {submitting ? 'Membuat Direct Order...' : 'Generate Tautan Pembayaran QRIS'}
          </button>
        </form>
      )}

      {/* Search & Status filter bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700"
        >
          <option value="all">Semua Status ({invoices.length})</option>
          <option value="pending_payment">Belum Bayar</option>
          <option value="waiting_verification">Verifikasi</option>
          <option value="paid">Lunas</option>
          <option value="rejected">Ditolak</option>
          <option value="expired">Kedaluwarsa</option>
          <option value="cancelled">Dibatalkan</option>
        </select>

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

      {/* Orders Table */}
      {loading ? (
        <div className="flex min-h-[30vh] items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3.5">Invoice / Order</th>
                  <th className="px-5 py-3.5">Klien</th>
                  <th className="px-5 py-3.5">Item</th>
                  <th className="px-5 py-3.5">Total QRIS</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredInvoices.map((inv) => {
                  const link = shareUrlFor(inv)
                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <p className="font-mono text-xs font-bold text-slate-900">{inv.invoice_number}</p>
                        <p className="text-[11px] text-slate-500">{formatDateTime(inv.created_at)}</p>
                      </td>
                      <td className="px-5 py-4 text-xs">
                        <p className="font-bold text-slate-900">{inv.user?.name}</p>
                        <p className="text-slate-500">{inv.user?.email}</p>
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-600">
                        {(inv.order?.items || []).map((i) => `${i.item_name} (${i.domain_name})`).join(', ')}
                      </td>
                      <td className="px-5 py-4 font-mono text-xs font-bold text-slate-900">
                        {formatRupiah(inv.total_amount)}
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={inv.status} customLabel={inv.status_label} />
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {inv.status === 'paid' && (
                            <button
                              type="button"
                              onClick={() =>
                                downloadAuthorizedPdf(
                                  `/admin/invoices/${inv.id}/pdf`,
                                  `Invoice-${inv.invoice_number}.pdf`
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
                            >
                              <FileText className="h-3 w-3" /> PDF
                            </button>
                          )}
                          {link && (
                            <button
                              type="button"
                              onClick={() => {
                                copyShareUrl(link)
                                setBanner({ type: 'success', text: `Tautan ${inv.invoice_number} disalin: ${link}` })
                              }}
                              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                            >
                              Salin Link
                            </button>
                          )}
                          {(inv.status === 'pending_payment' || inv.status === 'rejected') && (
                            <button
                              type="button"
                              onClick={() => handleCancelInvoice(inv.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
                            >
                              <XCircle className="h-3 w-3" /> Batal
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Quick Create Client Modal */}
      {showNewClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-extrabold text-slate-900">Tambah Akun Klien Baru</h3>

            {clientModalError && (
              <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                {clientModalError}
              </div>
            )}

            <form onSubmit={handleCreateClient} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Nama Lengkap *</label>
                <input
                  type="text"
                  required
                  value={clientForm.name}
                  onChange={(e) => setClientForm({ ...clientForm, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Email *</label>
                <input
                  type="email"
                  required
                  value={clientForm.email}
                  onChange={(e) => setClientForm({ ...clientForm, email: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">No. WhatsApp *</label>
                <input
                  type="text"
                  required
                  placeholder="081234567890"
                  value={clientForm.phone}
                  onChange={(e) => setClientForm({ ...clientForm, phone: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Nama Usaha (Opsional)</label>
                <input
                  type="text"
                  value={clientForm.company_name}
                  onChange={(e) => setClientForm({ ...clientForm, company_name: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewClient(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingClient}
                  className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {savingClient ? 'Menyimpan...' : 'Simpan Klien'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
