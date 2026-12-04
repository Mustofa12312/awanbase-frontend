import { useState } from 'react'
import { Link, Outlet, useNavigate } from 'react-router-dom'
import { Cloud, LayoutDashboard, Menu, MessageCircle, ShoppingBag, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { buildWhatsappUrl } from '../lib/format'

const CURRENT_YEAR = new Date().getFullYear()

export default function PublicLayout() {
  const { user, publicSettings, logout } = useAuth()
  const { itemCount } = useCart()
  const [mobileOpen, setMobileOpen] = useState(false)
  const navigate = useNavigate()

  const brandName = publicSettings?.brand_name || 'AwanBase'
  const waUrl = buildWhatsappUrl(
    publicSettings?.support_whatsapp,
    `Halo Tim ${brandName}, saya ingin konsultasi layanan domain & hosting.`
  )

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
              <Cloud className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight text-slate-900">{brandName}</span>
              <span className="hidden text-[11px] font-medium text-slate-500 sm:block">
                Domain & Hosting Transparan
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-semibold text-slate-600 md:flex">
            <a href="/#cek-domain" className="transition hover:text-blue-600">
              Cek Domain
            </a>
            <a href="/#paket-hosting" className="transition hover:text-blue-600">
              Paket Hosting
            </a>
            <a href="/#cara-kerja" className="transition hover:text-blue-600">
              Cara Kerja
            </a>
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
            {itemCount > 0 && (
              <Link
                to="/checkout"
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 transition hover:bg-blue-100"
              >
                <ShoppingBag className="h-4 w-4" />
                Checkout ({itemCount})
              </Link>
            )}

            {user ? (
              <>
                <Link
                  to={user.role === 'admin' ? '/admin' : '/client'}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  {user.role === 'admin' ? 'Admin Panel' : 'Client Area'}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
                >
                  Keluar
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  Masuk
                </Link>
                <Link
                  to="/register"
                  className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                >
                  Daftar
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="rounded-lg border border-slate-200 p-2 text-slate-700 md:hidden"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
            <div className="flex flex-col gap-3 text-sm font-semibold text-slate-700">
              <a href="/#cek-domain" onClick={() => setMobileOpen(false)}>
                Cek Domain
              </a>
              <a href="/#paket-hosting" onClick={() => setMobileOpen(false)}>
                Paket Hosting
              </a>
              <Link to="/checkout" onClick={() => setMobileOpen(false)} className="text-blue-600">
                Checkout ({itemCount})
              </Link>
              {user ? (
                <>
                  <Link
                    to={user.role === 'admin' ? '/admin' : '/client'}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl bg-slate-900 px-4 py-2.5 text-center text-white"
                  >
                    {user.role === 'admin' ? 'Buka Admin Panel' : 'Buka Client Area'}
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-slate-600"
                  >
                    Keluar
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-center"
                  >
                    Masuk
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl bg-blue-600 px-4 py-2 text-center text-white"
                  >
                    Daftar
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:px-6">
          <div>
            <p className="font-bold text-slate-900">{brandName}</p>
            <p className="mt-0.5 text-xs">{publicSettings?.brand_tagline}</p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <a
              href={waUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
            >
              <MessageCircle className="h-4 w-4" />
              Chat Tim {brandName}
            </a>
            <span className="text-xs">© {CURRENT_YEAR} {brandName}. All rights reserved.</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
