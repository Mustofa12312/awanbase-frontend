import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  CheckSquare,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShoppingCart,
  UserCheck,
  Users,
  X,
} from 'lucide-react'
import api from '../lib/api'
import BrandLogo from '../components/BrandLogo'
import { useAuth } from '../context/authContext'

const ADMIN_NAV = [
  { to: '/admin', label: 'Dashboard Ringkasan', icon: LayoutDashboard, end: true },
  { to: '/admin/verifications', label: 'Verifikasi Pembayaran', icon: CheckSquare, showBadge: true },
  { to: '/admin/orders', label: 'Pesanan & Direct Order', icon: ShoppingCart },
  { to: '/admin/services', label: 'Layanan & Pelanggan', icon: Globe },
  { to: '/admin/clients', label: 'Daftar Pelanggan', icon: Users },
  { to: '/admin/catalog', label: 'Katalog Hosting & TLD', icon: Package },
  { to: '/admin/settings', label: 'Pengaturan Sistem', icon: Settings },
]

export default function AdminLayout() {
  const { user, publicSettings, logout } = useAuth()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [waitingCount, setWaitingCount] = useState(0)
  const navigate = useNavigate()
  const location = useLocation()

  const brandName = publicSettings?.brand_name || 'AwanBase'

  useEffect(() => {
    let active = true
    const fetchBadgeCount = () => {
      api
        .get('/admin/dashboard')
        .then((res) => {
          if (active) setWaitingCount(Number(res.data?.metrics?.waiting_verification_count || 0))
        })
        .catch(() => {
          // ignore
        })
    }
    fetchBadgeCount()
    window.addEventListener('awanbase:verifications-updated', fetchBadgeCount)
    return () => {
      active = false
      window.removeEventListener('awanbase:verifications-updated', fetchBadgeCount)
    }
  }, [location.pathname])

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-slate-100/70 lg:flex">
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-slate-900 text-slate-100 transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <Link to="/" className="flex items-center gap-2.5">
            <BrandLogo
              logoUrl={publicSettings?.brand_logo_url}
              brandName={brandName}
              fallbackClassName="shadow-none"
            />
            <div>
              <span className="text-base font-extrabold text-white">{brandName}</span>
              <span className="block text-[11px] font-semibold text-blue-300">Admin Developer Panel</span>
            </div>
          </Link>
          <button type="button" onClick={() => setSidebarOpen(false)} className="lg:hidden">
            <X className="h-5 w-5 text-slate-400" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-4">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`
                }
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </span>
                {item.showBadge && waitingCount > 0 && (
                  <span className="rounded-full bg-amber-400 px-2 py-0.5 font-mono text-[11px] font-extrabold text-slate-950">
                    {waitingCount}
                  </span>
                )}
              </NavLink>
            )
          })}
        </nav>

        <div className="space-y-2.5 border-t border-slate-800 p-4">
          <Link
            to="/client"
            className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/60 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
          >
            <UserCheck className="h-4 w-4 text-emerald-400" />
            Lihat Tampilan Client Area
          </Link>
          <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-800 px-3 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-white">{user?.name}</p>
              <p className="truncate text-[11px] text-slate-400">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Keluar"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-700 hover:text-white"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="rounded-lg border border-slate-200 p-2 text-slate-700"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-sm font-bold text-slate-900">{brandName} Admin</span>
          <span className="w-8" />
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
