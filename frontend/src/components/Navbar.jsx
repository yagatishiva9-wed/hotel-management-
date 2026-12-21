import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Hotel,
  ShoppingBag,
  Menu,
  X,
  User,
  LogOut,
  LayoutDashboard,
  UtensilsCrossed,
  BedDouble,
  CalendarClock,
  Star,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { roleDashboardPath, roleLabel } from '../utils/formatters';

export const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition hover:text-gold ${
      isActive ? 'text-gold font-semibold' : 'text-navy/80'
    }`;

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <header className="no-print sticky top-0 z-40 border-b border-navy/10 bg-cream/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy text-gold shadow-sm">
            <Hotel className="h-5 w-5" />
          </div>
          <div>
            <span className="font-serif text-lg font-bold tracking-tight text-navy">
              Grand Horizon
            </span>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-dark">
              Hotel & Dining
            </p>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-7 lg:flex" aria-label="Main navigation">
          <NavLink to="/" className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/rooms" className={navLinkClass}>
            Rooms & Suites
          </NavLink>
          <NavLink to="/menu" className={navLinkClass}>
            Restaurant Menu
          </NavLink>
          <NavLink to="/reserve-table" className={navLinkClass}>
            Table Reservation
          </NavLink>
          <NavLink to="/reviews" className={navLinkClass}>
            Reviews
          </NavLink>
          <NavLink to="/about" className={navLinkClass}>
            About
          </NavLink>
        </nav>

        {/* Actions */}
        <div className="hidden items-center gap-3 lg:flex">
          <Link
            to="/cart"
            className="relative rounded-lg border border-navy/15 bg-white p-2 text-navy transition hover:border-gold hover:text-gold-dark"
            aria-label="Shopping Cart"
          >
            <ShoppingBag className="h-5 w-5" />
            {itemCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-gold px-1 text-[11px] font-bold text-navy">
                {itemCount}
              </span>
            )}
          </Link>

          {isAuthenticated ? (
            <div className="flex items-center gap-2">
              {user.role === 'customer' ? (
                <>
                  <Link to="/my-bookings" className="btn-outline py-2 text-xs">
                    My Stays
                  </Link>
                  <Link to="/my-orders" className="btn-outline py-2 text-xs">
                    My Orders
                  </Link>
                </>
              ) : (
                <Link to={roleDashboardPath(user.role)} className="btn-gold py-2 text-xs">
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </Link>
              )}

              <Link
                to="/profile"
                className="flex items-center gap-2 rounded-lg border border-navy/15 bg-white px-3 py-2 text-xs font-semibold text-navy hover:bg-sand/60"
              >
                <User className="h-4 w-4 text-gold-dark" />
                <span className="max-w-[100px] truncate">{user.name.split(' ')[0]}</span>
              </Link>
              <button
                onClick={handleLogout}
                title="Sign out"
                aria-label="Sign out"
                className="rounded-lg border border-navy/15 bg-white p-2 text-navy/70 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <Link to="/login" className="btn-outline py-2">
                Sign In
              </Link>
              <Link to="/register" className="btn-primary py-2">
                Join Now
              </Link>
            </div>
          )}
        </div>

        {/* Mobile menu toggle */}
        <div className="flex items-center gap-2 lg:hidden">
          <Link
            to="/cart"
            className="relative rounded-lg border border-navy/15 bg-white p-2 text-navy"
            aria-label="Shopping Cart"
          >
            <ShoppingBag className="h-5 w-5" />
            {itemCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-gold px-1 text-[11px] font-bold text-navy">
                {itemCount}
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle menu"
            className="rounded-lg border border-navy/15 bg-white p-2 text-navy"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-navy/10 bg-white px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-3">
            <Link to="/" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 py-1.5 text-sm font-medium text-navy">
              <Hotel className="h-4 w-4 text-gold-dark" /> Home
            </Link>
            <Link to="/rooms" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 py-1.5 text-sm font-medium text-navy">
              <BedDouble className="h-4 w-4 text-gold-dark" /> Rooms & Suites
            </Link>
            <Link to="/menu" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 py-1.5 text-sm font-medium text-navy">
              <UtensilsCrossed className="h-4 w-4 text-gold-dark" /> Restaurant Menu
            </Link>
            <Link to="/reserve-table" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 py-1.5 text-sm font-medium text-navy">
              <CalendarClock className="h-4 w-4 text-gold-dark" /> Table Reservation
            </Link>
            <Link to="/reviews" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 py-1.5 text-sm font-medium text-navy">
              <Star className="h-4 w-4 text-gold-dark" /> Reviews
            </Link>
            <Link to="/about" onClick={() => setMobileOpen(false)} className="py-1.5 text-sm font-medium text-navy">
              About Us
            </Link>

            <hr className="border-navy/10" />

            {isAuthenticated ? (
              <>
                <div className="rounded-lg bg-sand/60 p-3">
                  <p className="text-sm font-semibold text-navy">{user.name}</p>
                  <p className="text-xs text-navy/60">{roleLabel(user.role)}</p>
                </div>
                {user.role !== 'customer' && (
                  <Link
                    to={roleDashboardPath(user.role)}
                    onClick={() => setMobileOpen(false)}
                    className="btn-gold w-full justify-center"
                  >
                    Open Staff Dashboard
                  </Link>
                )}
                <Link to="/my-bookings" onClick={() => setMobileOpen(false)} className="btn-outline w-full justify-center">
                  My Bookings & Stays
                </Link>
                <Link to="/my-orders" onClick={() => setMobileOpen(false)} className="btn-outline w-full justify-center">
                  My Food Orders
                </Link>
                <Link to="/profile" onClick={() => setMobileOpen(false)} className="btn-outline w-full justify-center">
                  Profile & Invoices
                </Link>
                <button onClick={handleLogout} className="btn-primary w-full justify-center bg-rose-700 hover:bg-rose-800">
                  Sign Out
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <Link to="/login" onClick={() => setMobileOpen(false)} className="btn-outline justify-center">
                  Sign In
                </Link>
                <Link to="/register" onClick={() => setMobileOpen(false)} className="btn-primary justify-center">
                  Join Now
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
