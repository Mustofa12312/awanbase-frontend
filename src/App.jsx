import { Suspense, lazy } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { AuthProvider } from './context/AuthContext'
import { useAuth } from './context/authContext'
import { CartProvider } from './context/CartContext'
import PublicLayout from './layouts/PublicLayout'
import ClientLayout from './layouts/ClientLayout'
import AdminLayout from './layouts/AdminLayout'

const HomePage = lazy(() => import('./pages/HomePage'))
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'))
const PaySharePage = lazy(() => import('./pages/PaySharePage'))
const LoginPage = lazy(() => import('./pages/LoginPage'))
const RegisterPage = lazy(() => import('./pages/RegisterPage'))
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'))
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'))

const ClientDashboardPage = lazy(() => import('./pages/client/ClientDashboardPage'))
const ClientServicesPage = lazy(() => import('./pages/client/ClientServicesPage'))
const ClientInvoicesPage = lazy(() => import('./pages/client/ClientInvoicesPage'))
const ClientInvoiceDetailPage = lazy(() => import('./pages/client/ClientInvoiceDetailPage'))
const ClientProfilePage = lazy(() => import('./pages/client/ClientProfilePage'))

const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'))
const AdminVerificationsPage = lazy(() => import('./pages/admin/AdminVerificationsPage'))
const AdminOrdersPage = lazy(() => import('./pages/admin/AdminOrdersPage'))
const AdminServicesPage = lazy(() => import('./pages/admin/AdminServicesPage'))
const AdminClientsPage = lazy(() => import('./pages/admin/AdminClientsPage'))
const AdminCatalogPage = lazy(() => import('./pages/admin/AdminCatalogPage'))
const AdminSettingsPage = lazy(() => import('./pages/admin/AdminSettingsPage'))

function PageFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
    </div>
  )
}

function RequireAuth({ children, requiredRole }) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (requiredRole && user.role !== requiredRole) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/client'} replace />
  }

  return children
}

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          <Suspense fallback={<PageFallback />}>
            <Routes>
              {/* Public Storefront */}
              <Route element={<PublicLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/checkout" element={<CheckoutPage />} />
                <Route path="/pay/:shareToken" element={<PaySharePage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
              </Route>

              {/* Client Area */}
              <Route
                path="/client"
                element={
                  <RequireAuth>
                    <ClientLayout />
                  </RequireAuth>
                }
              >
                <Route index element={<ClientDashboardPage />} />
                <Route path="services" element={<ClientServicesPage />} />
                <Route path="invoices" element={<ClientInvoicesPage />} />
                <Route path="invoices/:id" element={<ClientInvoiceDetailPage />} />
                <Route path="profile" element={<ClientProfilePage />} />
              </Route>

              {/* Admin Panel */}
              <Route
                path="/admin"
                element={
                  <RequireAuth requiredRole="admin">
                    <AdminLayout />
                  </RequireAuth>
                }
              >
                <Route index element={<AdminDashboardPage />} />
                <Route path="verifications" element={<AdminVerificationsPage />} />
                <Route path="orders" element={<AdminOrdersPage />} />
                <Route path="services" element={<AdminServicesPage />} />
                <Route path="clients" element={<AdminClientsPage />} />
                <Route path="catalog" element={<AdminCatalogPage />} />
                <Route path="settings" element={<AdminSettingsPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  )
}
