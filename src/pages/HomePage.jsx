import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  FileCheck2,
  Globe,
  Info,
  Loader2,
  QrCode,
  RefreshCw,
  Search,
  Server,
  ShieldCheck,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react'
import api from '../lib/api'
import { formatDate, formatRupiah, getErrorMessage } from '../lib/format'
import { useCart } from '../context/cartContext'

export default function HomePage() {
  const navigate = useNavigate()
  const searchInputRef = useRef(null)
  const { cart, itemCount, estimatedTotal, setDomainItem, setHostingItem, calculateHostingSubtotal } = useCart()

  const [tlds, setTlds] = useState([])
  const [plans, setPlans] = useState([])
  const [query, setQuery] = useState('')
  const [checking, setChecking] = useState(false)
  const [checkError, setCheckError] = useState('')
  const [searchResult, setSearchResult] = useState(null)
  const [resultFilter, setResultFilter] = useState('all') // 'all' | 'available' | 'popular'
  const [domainYears, setDomainYears] = useState(1)
  const [hostingYears, setHostingYears] = useState(1)

  useEffect(() => {
    api.get('/public/tlds').then((res) => setTlds(res.data.tlds || [])).catch(() => {})
    api.get('/public/hosting-plans').then((res) => setPlans(res.data.plans || [])).catch(() => {})
  }, [])

  const runDomainSearch = async (rawDomain, fresh = false) => {
    if (!rawDomain.trim()) return
    setChecking(true)
    setCheckError('')
    try {
      const res = await api.get('/public/domains/check', {
        params: {
          domain: rawDomain.trim(),
          ...(fresh ? { fresh: 1 } : {}),
        },
      })
      setSearchResult(res.data)
    } catch (err) {
      setCheckError(getErrorMessage(err, 'Gagal memeriksa ketersediaan domain.'))
    } finally {
      setChecking(false)
    }
  }

  const handleSearchDomain = async (e) => {
    e.preventDefault()
    await runDomainSearch(query, false)
  }

  const handleQuickTldClick = (tld) => {
    const clean = query.trim().replace(/^\.+/, '')
    const base = clean.includes('.') ? clean.split('.')[0] : clean
    const nextQuery = base ? `${base}${tld}` : `namabisnis${tld}`
    setQuery(nextQuery)
    searchInputRef.current?.focus()
    if (base) {
      runDomainSearch(nextQuery, false)
    }
  }

  const handleToggleDomain = (item) => {
    if (cart.domain?.domain === item.domain && cart.domain?.duration_years === domainYears) {
      setDomainItem(null)
      return
    }
    setDomainItem({
      domain: item.domain,
      sld: item.sld,
      tld: item.tld,
      domain_tld_id: item.tld_id,
      register_price: item.register_price,
      renewal_price: item.renewal_price,
      duration_years: domainYears,
    })
  }

  const handleUseExistingDomainForHosting = (domainName) => {
    setDomainItem(null)
    if (!cart.hosting && plans.length > 0) {
      const preferred = plans.find((p) => p.is_featured) || plans[0]
      setHostingItem({ plan: preferred, duration_years: hostingYears })
    }
    navigate(`/checkout?mode=hosting&domain=${encodeURIComponent(domainName)}`)
  }

  const handleSelectPlan = (plan) => {
    if (cart.hosting?.plan?.id === plan.id && cart.hosting?.duration_years === hostingYears) {
      setHostingItem(null)
      return
    }
    setHostingItem({
      plan,
      duration_years: hostingYears,
    })
  }

  const filteredResults = (searchResult?.results || []).filter((item) => {
    if (resultFilter === 'available') return item.available === true
    if (resultFilter === 'popular') return item.is_popular || item.is_exact_match
    return true
  })

  // Collect all unique features across active plans for comparison matrix
  const allComparisonFeatures = Array.from(
    new Set(plans.flatMap((p) => p.features || []))
  )

  return (
    <div className="pb-28">
      {/* Hero + Real-Time Domain Checker */}
      <section
        id="cek-domain"
        className="border-b border-slate-200 bg-gradient-to-b from-slate-900 via-slate-900 to-blue-950 text-white"
      >
        <div className="mx-auto max-w-5xl px-4 py-14 text-center sm:px-6 sm:py-20">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-400/30 bg-blue-500/15 px-3.5 py-1 text-xs font-semibold text-blue-200">
            <ShieldCheck className="h-3.5 w-3.5" />
            Portal Resmi Domain & Hosting • Harga Transparan & Invoice PDF
          </span>
          <h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-5xl">
            Bangun Website Bisnis Anda dengan Biaya Infrastruktur yang Transparan
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            Cek ketersediaan domain secara real-time, pilih paket hosting siap pakai tanpa pusing konfigurasi teknis,
            bayar mudah via QRIS nominal pas, dan pantau masa aktif dalam satu Client Area.
          </p>

          {/* Search box */}
          <form onSubmit={handleSearchDomain} className="mx-auto mt-8 max-w-2xl">
            <div className="flex flex-col gap-2 rounded-2xl bg-white p-2 shadow-xl sm:flex-row">
              <div className="relative flex-1">
                <Search className="absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Ketik nama domain impian Anda (contoh: kopinusantara.id)"
                  className="w-full rounded-xl py-3 pr-3 pl-11 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none sm:text-base"
                />
              </div>
              <button
                type="submit"
                disabled={checking}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-blue-700 disabled:opacity-60"
              >
                {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Globe className="h-4 w-4" />}
                {checking ? 'Mengecek RDAP...' : 'Cek Domain'}
              </button>
            </div>
          </form>

          {/* Clickable TLD pills */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            {tlds.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => handleQuickTldClick(t.tld)}
                className="rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-blue-300 hover:bg-white/20"
              >
                <span className="font-mono font-bold text-white">{t.tld}</span>{' '}
                <span className="text-blue-200">{formatRupiah(t.register_price)}/thn</span>
              </button>
            ))}
          </div>

          {checkError && (
            <div className="mx-auto mt-6 max-w-2xl rounded-xl border border-rose-400/40 bg-rose-500/20 px-4 py-3 text-sm text-rose-100">
              {checkError}
            </div>
          )}

          {/* Domain search results */}
          {searchResult && (
            <div className="mx-auto mt-8 max-w-4xl overflow-hidden rounded-2xl border border-slate-200 bg-white text-left text-slate-900 shadow-2xl">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3.5">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase">Hasil Cek Real-Time (RDAP/WHOIS)</p>
                  <p className="text-sm font-bold text-slate-900">
                    Pencarian untuk <span className="font-mono text-blue-600">{searchResult.sld}</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
                    {[
                      { id: 'all', label: 'Semua' },
                      { id: 'available', label: 'Tersedia' },
                      { id: 'popular', label: 'Populer' },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setResultFilter(f.id)}
                        className={`rounded-md px-2.5 py-1 font-bold transition ${
                          resultFilter === f.id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-0.5">
                    {[1, 2, 3].map((yr) => (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => setDomainYears(yr)}
                        className={`rounded-md px-2.5 py-1 font-bold transition ${
                          domainYears === yr ? 'bg-blue-600 text-white' : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {yr} Thn
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={checking}
                    onClick={() => runDomainSearch(query || searchResult.query, true)}
                    title="Segarkan hasil RDAP langsung tanpa cache"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-bold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} />
                    Cek Ulang
                  </button>
                </div>
              </div>

              {searchResult.requested_tld && searchResult.requested_tld_supported === false && (
                <div className="flex items-start gap-2.5 border-b border-amber-200 bg-amber-50 px-5 py-3 text-xs text-amber-900">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <span>
                    Ekstensi <strong className="font-mono">{searchResult.requested_tld}</strong> belum tersedia di
                    katalog aktif kami. Berikut alternatif ekstensi resmi yang dapat Anda pilih untuk{' '}
                    <strong className="font-mono">{searchResult.sld}</strong>:
                  </span>
                </div>
              )}

              <div className="divide-y divide-slate-100">
                {filteredResults.length === 0 ? (
                  <p className="px-5 py-8 text-center text-sm text-slate-500">
                    Tidak ada domain yang cocok dengan filter ini.
                  </p>
                ) : (
                  filteredResults.map((item) => {
                    const isSelected = cart.domain?.domain === item.domain
                    const totalDomain = item.register_price * domainYears
                    const whois = item.whois_info

                    return (
                      <div
                        key={item.domain}
                        className={`flex flex-wrap items-center justify-between gap-4 px-5 py-4 ${
                          item.is_exact_match ? 'bg-blue-50/40' : ''
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-base font-bold text-slate-900">{item.domain}</span>
                            {item.available === true && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                                <CheckCircle2 className="h-3.5 w-3.5" /> Tersedia
                              </span>
                            )}
                            {item.available === false && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-800">
                                <XCircle className="h-3.5 w-3.5" /> Sudah Terdaftar
                              </span>
                            )}
                            {item.available === null && (
                              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                                Perlu Cek Manual
                              </span>
                            )}
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-500 uppercase">
                              {item.method}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-500">
                            Daftar baru <strong>{formatRupiah(item.register_price)}</strong>/thn • Perpanjangan{' '}
                            <strong>{formatRupiah(item.renewal_price)}</strong>/thn
                          </p>
                          {whois && (whois.registrar || whois.expires_at) && (
                            <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-slate-500">
                              <Info className="h-3 w-3 text-slate-400" />
                              {whois.registrar ? `Registrar: ${whois.registrar}` : 'Terdaftar di RDAP'}
                              {whois.expires_at ? ` • Kedaluwarsa: ${formatDate(whois.expires_at)}` : ''}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <p className="font-mono text-sm font-extrabold text-slate-900">
                              {formatRupiah(totalDomain)}
                            </p>
                            <p className="text-[11px] text-slate-500">untuk {domainYears} tahun</p>
                          </div>

                          {item.available !== false ? (
                            <button
                              type="button"
                              onClick={() => handleToggleDomain(item)}
                              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                                isSelected
                                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                                  : 'bg-slate-900 text-white hover:bg-blue-600'
                              }`}
                            >
                              {isSelected ? 'Dipilih ✓' : 'Pilih Domain'}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleUseExistingDomainForHosting(item.domain)}
                              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-blue-400 hover:text-blue-600"
                            >
                              Pakai untuk Hosting
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Hosting Plans Cards */}
      <section id="paket-hosting" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold tracking-wider text-blue-600 uppercase">Paket Hosting Terkelola</p>
            <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Performa Andal Tanpa Kerumitan Teknis
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">
              Semua paket sudah termasuk SSL gratis, backup rutin, dan pengelolaan penuh oleh tim teknis kami. Harga
              perpanjangan ditampilkan jujur sejak awal.
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
            {[1, 2, 3].map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => setHostingYears(yr)}
                className={`rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                  hostingYears === yr ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {yr} Tahun
              </button>
            ))}
          </div>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          {plans.map((plan) => {
            const gross = Number(plan.price_yearly) * hostingYears
            const total = calculateHostingSubtotal(plan, hostingYears)
            const discount =
              hostingYears === 2
                ? plan.discount_2y_percent
                : hostingYears === 3
                ? plan.discount_3y_percent
                : 0
            const isSelected = cart.hosting?.plan?.id === plan.id && cart.hosting?.duration_years === hostingYears

            return (
              <div
                key={plan.id}
                className={`relative flex flex-col rounded-2xl border bg-white p-6 shadow-sm transition hover:shadow-md ${
                  plan.is_featured ? 'border-blue-500 ring-2 ring-blue-500/20' : 'border-slate-200'
                }`}
              >
                {plan.is_featured && (
                  <span className="absolute -top-3 left-6 inline-flex items-center gap-1 rounded-full bg-blue-600 px-3 py-1 text-[11px] font-bold text-white shadow-sm">
                    <Sparkles className="h-3 w-3" /> Paling Laris
                  </span>
                )}

                <div>
                  <h3 className="text-xl font-extrabold text-slate-900">{plan.name}</h3>
                  <p className="mt-1 text-xs font-medium text-slate-500">{plan.tagline}</p>
                </div>

                <div className="mt-5 rounded-xl bg-slate-50 p-4">
                  {discount > 0 && (
                    <p className="font-mono text-xs text-slate-400 line-through">{formatRupiah(gross)}</p>
                  )}
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-mono text-2xl font-extrabold text-slate-900">{formatRupiah(total)}</span>
                    {discount > 0 && (
                      <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                        Hemat {discount}%
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    Untuk {hostingYears} tahun • Perpanjangan {formatRupiah(plan.renewal_price_yearly)}/thn
                  </p>
                </div>

                {plan.description && <p className="mt-4 text-xs leading-relaxed text-slate-600">{plan.description}</p>}

                <ul className="mt-5 flex-1 space-y-2.5">
                  {(plan.features || []).map((feat, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={() => handleSelectPlan(plan)}
                  className={`mt-6 w-full rounded-xl px-4 py-3 text-sm font-bold transition ${
                    isSelected
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : plan.is_featured
                      ? 'bg-blue-600 text-white hover:bg-blue-700'
                      : 'bg-slate-900 text-white hover:bg-blue-600'
                  }`}
                >
                  {isSelected ? 'Paket Dipilih ✓' : `Pilih Paket ${plan.name}`}
                </button>
              </div>
            )
          })}
        </div>

        {/* Full Hosting & Domain Transparency Comparison Tables */}
        {plans.length > 0 && (
          <div className="mt-16 space-y-12">
            <div>
              <h3 className="text-xl font-extrabold text-slate-900">Perbandingan Lengkap Paket Hosting</h3>
              <p className="mt-1 text-sm text-slate-600">
                Rincian biaya tahun pertama, paket multi-tahun, dan biaya perpanjangan tanpa biaya tersembunyi.
              </p>
              <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-700">
                      <tr>
                        <th className="px-5 py-4">Spesifikasi & Harga</th>
                        {plans.map((p) => (
                          <th key={p.id} className="px-5 py-4 text-center">
                            <span className="text-sm font-extrabold text-slate-900">{p.name}</span>
                            {p.is_featured && (
                              <span className="ml-1.5 rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                                Laris
                              </span>
                            )}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                      <tr>
                        <td className="px-5 py-3.5 font-semibold text-slate-700">Harga Sewa 1 Tahun</td>
                        {plans.map((p) => (
                          <td key={p.id} className="px-5 py-3.5 text-center font-mono font-bold text-slate-900">
                            {formatRupiah(p.price_yearly)}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="px-5 py-3.5 font-semibold text-slate-700">Paket 2 Tahun</td>
                        {plans.map((p) => (
                          <td key={p.id} className="px-5 py-3.5 text-center font-mono">
                            <span className="font-bold text-slate-900">{formatRupiah(p.price_2y_total)}</span>
                            {p.discount_2y_percent > 0 && (
                              <span className="ml-1 text-[11px] font-bold text-emerald-700">
                                (-{p.discount_2y_percent}%)
                              </span>
                            )}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="px-5 py-3.5 font-semibold text-slate-700">Paket 3 Tahun</td>
                        {plans.map((p) => (
                          <td key={p.id} className="px-5 py-3.5 text-center font-mono">
                            <span className="font-bold text-slate-900">{formatRupiah(p.price_3y_total)}</span>
                            {p.discount_3y_percent > 0 && (
                              <span className="ml-1 text-[11px] font-bold text-emerald-700">
                                (-{p.discount_3y_percent}%)
                              </span>
                            )}
                          </td>
                        ))}
                      </tr>
                      <tr className="bg-slate-50/70">
                        <td className="px-5 py-3.5 font-semibold text-slate-700">Biaya Perpanjangan / Tahun</td>
                        {plans.map((p) => (
                          <td key={p.id} className="px-5 py-3.5 text-center font-mono font-semibold text-blue-700">
                            {formatRupiah(p.renewal_price_yearly)}/thn
                          </td>
                        ))}
                      </tr>
                      {allComparisonFeatures.map((feat, idx) => (
                        <tr key={idx}>
                          <td className="px-5 py-3 text-slate-700">{feat}</td>
                          {plans.map((p) => {
                            const hasFeat = (p.features || []).includes(feat)
                            return (
                              <td key={p.id} className="px-5 py-3 text-center">
                                {hasFeat ? (
                                  <Check className="mx-auto h-4 w-4 text-emerald-600" />
                                ) : (
                                  <span className="text-slate-300">—</span>
                                )}
                              </td>
                            )
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {tlds.length > 0 && (
              <div>
                <h3 className="text-xl font-extrabold text-slate-900">Daftar Harga Resmi Ekstensi Domain</h3>
                <p className="mt-1 text-sm text-slate-600">
                  Transparansi biaya pendaftaran baru dan biaya perpanjangan per tahun untuk seluruh ekstensi aktif.
                </p>
                <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 uppercase">
                        <tr>
                          <th className="px-5 py-3.5">Ekstensi</th>
                          <th className="px-5 py-3.5">Daftar Baru / Thn</th>
                          <th className="px-5 py-3.5">Perpanjangan / Thn</th>
                          <th className="px-5 py-3.5">Durasi Sewa</th>
                          <th className="px-5 py-3.5 text-right">Cek Ketersediaan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {tlds.map((t) => (
                          <tr key={t.id} className="hover:bg-slate-50/70">
                            <td className="px-5 py-3.5 font-mono font-bold text-slate-900">
                              {t.tld}
                              {t.is_popular && (
                                <span className="ml-2 rounded-full bg-blue-100 px-2 py-0.5 font-sans text-[10px] font-bold text-blue-700">
                                  Populer
                                </span>
                              )}
                            </td>
                            <td className="px-5 py-3.5 font-mono font-bold text-slate-900">
                              {formatRupiah(t.register_price)}
                            </td>
                            <td className="px-5 py-3.5 font-mono text-slate-600">
                              {formatRupiah(t.renewal_price)}
                            </td>
                            <td className="px-5 py-3.5 text-xs text-slate-600">
                              {t.min_years}–{t.max_years} Tahun
                            </td>
                            <td className="px-5 py-3.5 text-right">
                              <a
                                href="#cek-domain"
                                onClick={() => handleQuickTldClick(t.tld)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-blue-400 hover:text-blue-600"
                              >
                                Cek {t.tld}
                              </a>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Trust & How it works */}
      <section id="cara-kerja" className="border-t border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center">
            <p className="text-xs font-bold tracking-wider text-blue-600 uppercase">Alur Transparan</p>
            <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Kenapa Klien Bisnis Mempercayai AwanBase?
            </h2>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Globe,
                title: '1. Cek Domain Real-Time',
                desc: 'Ketersediaan domain dicek langsung ke RDAP/WHOIS resmi dengan harga daftar & perpanjangan terbuka.',
              },
              {
                icon: QrCode,
                title: '2. QRIS Nominal Pas',
                desc: 'Setiap tagihan memiliki kode unik 3 digit & QRIS dinamis sehingga pembayaran cepat diverifikasi.',
              },
              {
                icon: Server,
                title: '3. Setup Aman Oleh Admin',
                desc: 'Pendaftaran registrar dan konfigurasi server ditangani penuh oleh developer tanpa risiko salah ubah DNS.',
              },
              {
                icon: FileCheck2,
                title: '4. Invoice PDF & Pengingat',
                desc: 'Dapatkan Invoice PDF berstempel LUNAS serta pengingat otomatis sebelum masa aktif berakhir.',
              },
            ].map((step) => {
              const Icon = step.icon
              return (
                <div key={step.title} className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-sm font-bold text-slate-900">{step.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{step.desc}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Sticky Checkout Bar */}
      {itemCount > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 shadow-2xl backdrop-blur">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="rounded-lg bg-blue-100 px-2.5 py-1 text-xs font-bold text-blue-800">
                {itemCount} Item Dipilih
              </span>
              {cart.domain && (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs font-semibold text-slate-700">
                  {cart.domain.domain} ({cart.domain.duration_years} thn)
                  <button
                    type="button"
                    onClick={() => setDomainItem(null)}
                    aria-label="Hapus domain"
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              )}
              {cart.hosting && (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700">
                  Hosting {cart.hosting.plan.name} ({cart.hosting.duration_years} thn)
                  <button
                    type="button"
                    onClick={() => setHostingItem(null)}
                    aria-label="Hapus hosting"
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              )}
            </div>

            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-[11px] text-slate-500">Estimasi Subtotal</p>
                <p className="font-mono text-base font-extrabold text-slate-900">{formatRupiah(estimatedTotal)}</p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/checkout')}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700"
              >
                Lanjut Checkout
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
