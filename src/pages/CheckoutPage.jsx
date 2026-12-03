import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  CheckCircle2,
  Globe,
  Loader2,
  Lock,
  Search,
  Server,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react'
import api from '../lib/api'
import { formatRupiah, getErrorMessage } from '../lib/format'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'

export default function CheckoutPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { user, login, register } = useAuth()
  const { cart, setDomainItem, setHostingItem, clearCart, calculateHostingSubtotal } = useCart()

  const [tlds, setTlds] = useState([])
  const [plans, setPlans] = useState([])

  // Mode: 'bundle' | 'domain' | 'hosting'
  const [mode, setMode] = useState(() => {
    const queryMode = searchParams.get('mode')
    if (queryMode === 'hosting' || queryMode === 'domain' || queryMode === 'bundle') {
      return queryMode
    }
    if (cart.domain && cart.hosting) return 'bundle'
    if (cart.domain) return 'domain'
    if (cart.hosting) return 'hosting'
    return 'bundle'
  })

  const [sld, setSld] = useState(cart.domain?.sld || '')
  const [selectedTldId, setSelectedTldId] = useState(cart.domain?.domain_tld_id || '')
  const [domainYears, setDomainYears] = useState(cart.domain?.duration_years || 1)
  const [domainCheckStatus, setDomainCheckStatus] = useState(null)
  const [checkingDomain, setCheckingDomain] = useState(false)

  const [selectedPlanId, setSelectedPlanId] = useState(cart.hosting?.plan?.id || '')
  const [hostingYears, setHostingYears] = useState(cart.hosting?.duration_years || 1)
  const [existingDomain, setExistingDomain] = useState(() => searchParams.get('domain') || '')
  const [notes, setNotes] = useState('')

  // Inline guest auth
  const [authTab, setAuthTab] = useState('register')
  const [authForm, setAuthForm] = useState({
    name: '',
    email: '',
    phone: '',
    company_name: '',
    password: '',
    password_confirmation: '',
  })

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api.get('/public/tlds').then((res) => {
      if (!active) return
      const list = res.data.tlds || []
      setTlds(list)
      setSelectedTldId((prev) => prev || list[0]?.id || '')
    })
    api.get('/public/hosting-plans').then((res) => {
      if (!active) return
      const list = res.data.plans || []
      setPlans(list)
      setSelectedPlanId((prev) => prev || list[0]?.id || '')
    })
    return () => {
      active = false
    }
  }, [])

  const activeTld = tlds.find((t) => Number(t.id) === Number(selectedTldId))
  const activePlan = plans.find((p) => Number(p.id) === Number(selectedPlanId))

  const minDomainYears = Number(activeTld?.min_years || 1)
  const maxDomainYears = Number(activeTld?.max_years || 3)
  const domainYearOptions = Array.from(
    { length: Math.max(1, maxDomainYears - minDomainYears + 1) },
    (_, i) => minDomainYears + i
  )
  const effectiveDomainYears = Math.min(Math.max(domainYears, minDomainYears), maxDomainYears)

  const includeDomain = mode === 'bundle' || mode === 'domain'
  const includeHosting = mode === 'bundle' || mode === 'hosting'

  const domainSubtotal = includeDomain && activeTld ? activeTld.register_price * effectiveDomainYears : 0
  const hostingGross = includeHosting && activePlan ? Number(activePlan.price_yearly) * Number(hostingYears) : 0
  const hostingSubtotal = includeHosting && activePlan ? calculateHostingSubtotal(activePlan, Number(hostingYears)) : 0
  const hostingSavings = Math.max(0, hostingGross - hostingSubtotal)
  const subtotal = domainSubtotal + hostingSubtotal

  const cleanSldPreview = sld
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0]
    .split('.')[0]

  const fullPreviewDomain = cleanSldPreview && activeTld ? `${cleanSldPreview}${activeTld.tld}` : ''

  const handleQuickCheckDomain = async () => {
    if (!fullPreviewDomain) return
    setCheckingDomain(true)
    setDomainCheckStatus(null)
    try {
      const res = await api.get('/public/domains/check', { params: { domain: fullPreviewDomain } })
      const exact = (res.data.results || []).find((r) => r.domain === fullPreviewDomain)
      setDomainCheckStatus(exact || null)
    } catch (err) {
      setDomainCheckStatus({ available: null, message: getErrorMessage(err, 'Gagal memeriksa domain.') })
    } finally {
      setCheckingDomain(false)
    }
  }

  const handlePlaceOrder = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      // If not authenticated, register or login first seamlessly
      if (!user) {
        if (authTab === 'register') {
          await register(authForm)
        } else {
          await login(authForm.email, authForm.password)
        }
      }

      const payload = { notes: notes || null }

      if (includeDomain) {
        payload.domain = {
          domain_tld_id: Number(selectedTldId),
          sld: sld.trim(),
          duration_years: effectiveDomainYears,
        }
      }

      if (includeHosting) {
        payload.hosting = {
          hosting_plan_id: Number(selectedPlanId),
          duration_years: Number(hostingYears),
          ...(includeDomain ? {} : { domain_name: existingDomain.trim() }),
        }
      }

      const res = await api.post('/client/orders', payload)
      clearCart()
      navigate(`/client/invoices/${res.data.invoice.id}`)
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal memproses pesanan. Periksa kembali data Anda.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">Checkout & Buat Tagihan QRIS</h1>
        <p className="mt-1 text-sm text-slate-600">
          Pilih domain, paket hosting, atau keduanya dalam satu pesanan. Invoice QRIS dinamis akan langsung terbit.
        </p>
      </div>

      {/* Mode Selector */}
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          { id: 'bundle', label: 'Bundel Domain + Hosting', desc: 'Lengkap siap online' },
          { id: 'domain', label: 'Domain Saja', desc: 'Registrasi nama domain' },
          { id: 'hosting', label: 'Hosting Saja', desc: 'Gunakan domain yang sudah ada' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setMode(item.id)}
            className={`rounded-2xl border p-4 text-left transition ${
              mode === item.id
                ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/20'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <p className="text-sm font-bold text-slate-900">{item.label}</p>
            <p className="mt-0.5 text-xs text-slate-500">{item.desc}</p>
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handlePlaceOrder} className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {/* Domain configuration */}
          {includeDomain && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Globe className="h-5 w-5 text-blue-600" />
                  <h2 className="text-base font-bold text-slate-900">Konfigurasi Domain</h2>
                </div>
                {cart.domain && (
                  <button
                    type="button"
                    onClick={() => {
                      setDomainItem(null)
                      setSld('')
                      setDomainCheckStatus(null)
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Reset
                  </button>
                )}
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-12">
                <div className="sm:col-span-6">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Nama Domain</label>
                  <input
                    type="text"
                    required
                    value={sld}
                    onChange={(e) => {
                      setSld(e.target.value)
                      setDomainCheckStatus(null)
                    }}
                    placeholder="namausaha"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Ekstensi</label>
                  <select
                    value={selectedTldId}
                    onChange={(e) => {
                      setSelectedTldId(e.target.value)
                      setDomainCheckStatus(null)
                    }}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 font-mono text-sm focus:border-blue-500 focus:outline-none"
                  >
                    {tlds.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.tld}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-3">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Durasi</label>
                  <select
                    value={effectiveDomainYears}
                    onChange={(e) => setDomainYears(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
                  >
                    {domainYearOptions.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr} Tahun
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {fullPreviewDomain && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-slate-500">Domain:</span>
                    <span className="font-mono font-bold text-slate-900">{fullPreviewDomain}</span>
                    {domainCheckStatus?.available === true && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 font-bold text-emerald-800">
                        <CheckCircle2 className="h-3 w-3" /> Tersedia
                      </span>
                    )}
                    {domainCheckStatus?.available === false && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 font-bold text-rose-800">
                        <XCircle className="h-3 w-3" /> Sudah Terdaftar
                      </span>
                    )}
                    {domainCheckStatus && domainCheckStatus.available === null && (
                      <span className="font-semibold text-amber-700">{domainCheckStatus.message}</span>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={checkingDomain}
                    onClick={handleQuickCheckDomain}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                  >
                    {checkingDomain ? <Loader2 className="h-3 w-3 animate-spin" /> : <Search className="h-3 w-3" />}
                    Cek Ketersediaan
                  </button>
                </div>
              )}

              {activeTld && (
                <p className="mt-2.5 text-xs text-slate-500">
                  Harga daftar: {formatRupiah(activeTld.register_price)}/thn • Perpanjangan tahun berikutnya:{' '}
                  {formatRupiah(activeTld.renewal_price)}/thn
                </p>
              )}
            </div>
          )}

          {/* Hosting configuration */}
          {includeHosting && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Server className="h-5 w-5 text-blue-600" />
                  <h2 className="text-base font-bold text-slate-900">Konfigurasi Paket Hosting</h2>
                </div>
                {cart.hosting && (
                  <button
                    type="button"
                    onClick={() => setHostingItem(null)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Reset
                  </button>
                )}
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Paket Hosting</label>
                  <select
                    value={selectedPlanId}
                    onChange={(e) => setSelectedPlanId(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
                  >
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — {formatRupiah(p.price_yearly)}/thn
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Durasi Sewa</label>
                  <select
                    value={hostingYears}
                    onChange={(e) => setHostingYears(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
                  >
                    <option value={1}>1 Tahun</option>
                    <option value={2}>
                      2 Tahun {activePlan?.discount_2y_percent ? `(Hemat ${activePlan.discount_2y_percent}%)` : ''}
                    </option>
                    <option value={3}>
                      3 Tahun {activePlan?.discount_3y_percent ? `(Hemat ${activePlan.discount_3y_percent}%)` : ''}
                    </option>
                  </select>
                </div>
              </div>

              {!includeDomain && (
                <div className="mt-3">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Nama Domain yang Sudah Dimiliki *
                  </label>
                  <input
                    type="text"
                    required
                    value={existingDomain}
                    onChange={(e) => setExistingDomain(e.target.value)}
                    placeholder="contoh: tokoanda.com"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm focus:border-blue-500 focus:outline-none"
                  />
                </div>
              )}

              {activePlan && (
                <p className="mt-2.5 text-xs text-slate-500">
                  Perpanjangan tahun berikutnya: {formatRupiah(activePlan.renewal_price_yearly)}/thn
                </p>
              )}
            </div>
          )}

          {/* Account registration / login if guest */}
          {!user ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Lock className="h-4 w-4 text-blue-600" />
                  <h2 className="text-base font-bold text-slate-900">Data Akun Pelanggan</h2>
                </div>
                <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setAuthTab('register')}
                    className={`rounded-md px-3 py-1.5 ${authTab === 'register' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600'}`}
                  >
                    Daftar Baru
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthTab('login')}
                    className={`rounded-md px-3 py-1.5 ${authTab === 'login' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600'}`}
                  >
                    Sudah Punya Akun
                  </button>
                </div>
              </div>

              {authTab === 'register' ? (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Nama Lengkap *</label>
                    <input
                      type="text"
                      required
                      value={authForm.name}
                      onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Nomor WhatsApp *</label>
                    <input
                      type="text"
                      required
                      placeholder="081234567890"
                      value={authForm.phone}
                      onChange={(e) => setAuthForm({ ...authForm, phone: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Email *</label>
                    <input
                      type="email"
                      required
                      value={authForm.email}
                      onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Nama Usaha / Instansi</label>
                    <input
                      type="text"
                      value={authForm.company_name}
                      onChange={(e) => setAuthForm({ ...authForm, company_name: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Password (min 8) *</label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={authForm.password}
                      onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Konfirmasi Password *</label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={authForm.password_confirmation}
                      onChange={(e) => setAuthForm({ ...authForm, password_confirmation: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              ) : (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Email *</label>
                    <input
                      type="email"
                      required
                      value={authForm.email}
                      onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Password *</label>
                    <input
                      type="password"
                      required
                      value={authForm.password}
                      onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
              <div>
                <p className="font-bold">Login sebagai {user.name}</p>
                <p className="text-xs text-emerald-800">{user.email} • Invoice akan tersimpan di akun Anda.</p>
              </div>
            </div>
          )}

          {/* Notes */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Catatan Pesanan untuk Tim AwanBase (Opsional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Mohon sekalian buatkan email info@domain.id"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Summary Card */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-extrabold text-slate-900">Ringkasan Tagihan</h2>

            <div className="mt-4 space-y-3 border-b border-slate-200 pb-4 text-sm">
              {includeDomain && (
                <div className="flex justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900">
                      Domain {fullPreviewDomain || activeTld?.tld}
                    </p>
                    <p className="text-xs text-slate-500">Registrasi {effectiveDomainYears} tahun</p>
                  </div>
                  <p className="font-mono font-bold text-slate-900">{formatRupiah(domainSubtotal)}</p>
                </div>
              )}

              {includeHosting && (
                <div className="flex justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900">Hosting {activePlan?.name}</p>
                    <p className="text-xs text-slate-500">
                      Durasi {hostingYears} tahun
                      {hostingSavings > 0 && ` • Hemat ${formatRupiah(hostingSavings)}`}
                    </p>
                  </div>
                  <div className="text-right">
                    {hostingSavings > 0 && (
                      <p className="font-mono text-[11px] text-slate-400 line-through">
                        {formatRupiah(hostingGross)}
                      </p>
                    )}
                    <p className="font-mono font-bold text-slate-900">{formatRupiah(hostingSubtotal)}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono font-semibold">{formatRupiah(subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Kode Unik QRIS (3 digit)</span>
                <span className="text-xs font-semibold text-blue-600">Otomatis saat terbit</span>
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-blue-50 p-3.5 text-xs leading-relaxed text-blue-900">
              <p className="flex items-center gap-1.5 font-bold">
                <ShieldCheck className="h-4 w-4 text-blue-600" /> Pembayaran Aman & Transparan
              </p>
              <p className="mt-1">
                Masa aktif layanan baru akan dihitung mulai saat Admin memverifikasi pembayaran dan menyelesaikan setup
                domain/hosting Anda.
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting || subtotal <= 0}
              className="mt-5 w-full rounded-xl bg-blue-600 px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60"
            >
              {submitting ? 'Membuat Invoice QRIS...' : 'Generate Invoice & Bayar QRIS'}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
