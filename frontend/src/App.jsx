import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LocationProvider } from './context/LocationContext';
import { CartProvider } from './context/CartContext';
import { ToastProvider } from './context/ToastContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LoadingSpinner } from './components/LoadingSpinner';

import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { RoomsPage } from './pages/RoomsPage';
import { RoomDetailPage } from './pages/RoomDetailPage';
import { MenuPage } from './pages/MenuPage';
import { TableReservationPage } from './pages/TableReservationPage';
import { CartPage } from './pages/CartPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { MyOrdersPage } from './pages/MyOrdersPage';
import { ReviewsPage } from './pages/ReviewsPage';
import { ProfilePage } from './pages/ProfilePage';
import { InvoicePage } from './pages/InvoicePage';

import { AdminDashboard } from './admin/AdminDashboard';
import { RestaurantManagerDashboard } from './staff/RestaurantManagerDashboard';
import { ReceptionistDashboard } from './staff/ReceptionistDashboard';
import { KitchenDashboard } from './staff/KitchenDashboard';

const PublicLayout = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isAdmin = user?.role === 'admin';
  const isOnCustomerPage = ['/', '/rooms', '/menu', '/reserve-table', '/reviews', '/about'].some(
    (p) => (p === '/' ? location.pathname === '/' : location.pathname.startsWith(p))
  );

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/admin');
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        {isAdmin && (
          <div className="no-print w-full border-b border-gold/30 bg-amber-50/90 px-3 py-2 sm:px-4 lg:px-5">
            <div className="relative flex min-h-[34px] items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleBack}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-navy/15 bg-white px-3.5 py-1.5 text-xs font-semibold text-navy shadow-sm transition hover:border-gold hover:bg-cream sm:absolute sm:left-0"
                aria-label="Go back"
              >
                <ArrowLeft className="h-3.5 w-3.5 text-gold-dark" />
                <span>Back</span>
              </button>
              {isOnCustomerPage && (
                <p className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-white/80 px-3.5 py-1 text-center text-[11px] font-semibold text-amber-900 shadow-sm sm:text-xs">
                  <Eye className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                  <span>
                    Admin Read-Only Preview — booking &amp; cart actions are disabled
                  </span>
                </p>
              )}
            </div>
          </div>
        )}
        <Outlet />
      </main>
      {!isAdmin && <Footer />}
    </div>
  );
};

// Admin accounts stay in /admin after login, and can preview public pages read-only,
// while personal guest routes (cart, my-bookings, my-orders, login, register) redirect to /admin.
const BlockAdminRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) {
    return <LoadingSpinner fullScreen label="Verifying your session..." />;
  }
  if (user?.role === 'admin') {
    return <Navigate to="/admin" replace />;
  }
  return children;
};

function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <LocationProvider>
            <CartProvider>
              <Routes>
                {/* Public & Customer Routes (Admin may preview read-only to verify changes) */}
                <Route element={<PublicLayout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route
                    path="/login"
                    element={
                      <BlockAdminRoute>
                        <LoginPage />
                      </BlockAdminRoute>
                    }
                  />
                  <Route
                    path="/register"
                    element={
                      <BlockAdminRoute>
                        <RegisterPage />
                      </BlockAdminRoute>
                    }
                  />
                  <Route
                    path="/forgot-password"
                    element={
                      <BlockAdminRoute>
                        <ForgotPasswordPage />
                      </BlockAdminRoute>
                    }
                  />
                  <Route path="/rooms" element={<RoomsPage />} />
                  <Route path="/rooms/:id" element={<RoomDetailPage />} />
                  <Route path="/menu" element={<MenuPage />} />
                  <Route path="/reserve-table" element={<TableReservationPage />} />
                  <Route path="/reviews" element={<ReviewsPage />} />
                  <Route
                    path="/cart"
                    element={
                      <BlockAdminRoute>
                        <CartPage />
                      </BlockAdminRoute>
                    }
                  />

                  <Route
                    path="/my-bookings"
                    element={
                      <BlockAdminRoute>
                        <ProtectedRoute>
                          <MyBookingsPage />
                        </ProtectedRoute>
                      </BlockAdminRoute>
                    }
                  />
                  <Route
                    path="/my-orders"
                    element={
                      <BlockAdminRoute>
                        <ProtectedRoute>
                          <MyOrdersPage />
                        </ProtectedRoute>
                      </BlockAdminRoute>
                    }
                  />
                  <Route
                    path="/profile"
                    element={
                      <ProtectedRoute>
                        <ProfilePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/invoices/:id"
                    element={
                      <ProtectedRoute>
                        <InvoicePage />
                      </ProtectedRoute>
                    }
                  />
                </Route>

                {/* Role-Based Operations Dashboards */}
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/staff/restaurant"
                  element={
                    <ProtectedRoute allowedRoles={['admin', 'restaurant_manager']}>
                      <RestaurantManagerDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/staff/reception"
                  element={
                    <ProtectedRoute allowedRoles={['admin', 'receptionist']}>
                      <ReceptionistDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/staff/kitchen"
                  element={
                    <ProtectedRoute allowedRoles={['admin', 'restaurant_manager', 'kitchen_staff']}>
                      <KitchenDashboard />
                    </ProtectedRoute>
                  }
                />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </CartProvider>
          </LocationProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
