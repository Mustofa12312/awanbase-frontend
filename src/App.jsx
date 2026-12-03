import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { AuthProvider, useAuth } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import PublicLayout from './layouts/PublicLayout'
import ClientLayout from './layouts/ClientLayout'
import AdminLayout from './layouts/AdminLayout'
import HomePage from './pages/HomePage'
import CheckoutPage from './pages/CheckoutPage'
import PaySharePage from './pages/PaySharePage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import ClientDashboardPage from './pages/client/ClientDashboardPage'
import ClientServicesPage from './pages/client/ClientServicesPage'
import ClientInvoicesPage from './pages/client/ClientInvoicesPage'
import ClientInvoiceDetailPage from './pages/client/ClientInvoiceDetailPage'
import ClientProfilePage from './pages/client/ClientProfilePage'
import AdminDashboardPage from './pages/admin/AdminDashboardPage'
import AdminVerificationsPage from './pages/admin/AdminVerificationsPage'
import AdminOrdersPage from './pages/admin/AdminOrdersPage'
import AdminServicesPage from './pages/admin/AdminServicesPage'
import AdminCatalogPage from './pages/admin/AdminCatalogPage'
import AdminSettingsPage from './pages/admin/AdminSettingsPage'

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
          <Routes>
            {/* Public Storefront */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/pay/:shareToken" element={<PaySharePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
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
              <Route path="catalog" element={<AdminCatalogPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  )
}
