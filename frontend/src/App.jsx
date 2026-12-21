import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ToastProvider } from './context/ToastContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ProtectedRoute } from './components/ProtectedRoute';

import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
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

const PublicLayout = () => (
  <div className="flex min-h-screen flex-col">
    <Navbar />
    <main className="flex-1">
      <Outlet />
    </main>
    <Footer />
  </div>
);

function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <Routes>
              {/* Public & Customer Routes */}
              <Route element={<PublicLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/rooms" element={<RoomsPage />} />
                <Route path="/rooms/:id" element={<RoomDetailPage />} />
                <Route path="/menu" element={<MenuPage />} />
                <Route path="/reserve-table" element={<TableReservationPage />} />
                <Route path="/reviews" element={<ReviewsPage />} />
                <Route path="/cart" element={<CartPage />} />

                <Route
                  path="/my-bookings"
                  element={
                    <ProtectedRoute>
                      <MyBookingsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/my-orders"
                  element={
                    <ProtectedRoute>
                      <MyOrdersPage />
                    </ProtectedRoute>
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
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
