import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  Eye,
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
  Info,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { roleDashboardPath, roleLabel } from '../utils/formatters';

export const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [mobileOpen]);

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition hover:text-gold ${
      isActive ? 'text-gold font-semibold' : 'text-navy/80'
    }`;

  const mobileNavLinkClass = ({ isActive }) =>
    `flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
      isActive
        ? 'bg-navy text-gold font-semibold'
        : 'text-navy hover:bg-sand/70 active:bg-sand'
    }`;

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  // Admin uses the same clean light navbar design with logo near the left edge,
  // preview links centered, and Dashboard / Customer Page + Sign Out near the right edge.
  // The Back button lives inside the webpage body (PublicLayout), not on the navbar.
  if (isAuthenticated && user?.role === 'admin') {
    const isOnCustomerPage = ['/', '/rooms', '/menu', '/reserve-table', '/reviews', '/about'].some(
      (p) => (p === '/' ? location.pathname === '/' : location.pathname.startsWith(p))
    );

    return (
      <header className="no-print sticky top-0 z-40 border-b border-navy/10 bg-cream/95 backdrop-blur-md">
        <div className="flex w-full items-center justify-between gap-3 px-3 py-3 sm:px-4 lg:px-5">
          <Link to="/admin" className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-navy text-gold shadow-sm sm:h-10 sm:w-10">
              <Hotel className="h-5 w-5" />
            </div>
            <div className="min-w-0 leading-tight">
              <span className="block truncate font-serif text-base font-bold tracking-tight text-navy sm:text-lg">
                Grand Horizon
              </span>
              <p className="truncate text-[9px] font-semibold uppercase tracking-[0.18em] text-gold-dark sm:text-[10px] sm:tracking-[0.2em]">
                Admin Console
              </p>
            </div>
          </Link>

          <nav
            className="hidden flex-1 items-center justify-center gap-7 lg:flex"
            aria-label="Admin preview navigation"
          >
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/rooms" className={navLinkClass}>
              Rooms &amp; Suites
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

          <div className="flex shrink-0 items-center justify-end gap-2">
            {isOnCustomerPage ? (
              <Link to="/admin" className="btn-gold py-2 text-xs">
                <LayoutDashboard className="h-4 w-4" />
                <span className="hidden sm:inline">Admin Dashboard</span>
                <span className="sm:hidden">Dashboard</span>
              </Link>
            ) : (
              <Link to="/" className="btn-gold py-2 text-xs">
                <Eye className="h-4 w-4" />
                <span className="hidden sm:inline">Customer Page</span>
                <span className="sm:hidden">Preview</span>
              </Link>
            )}
            <button
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
              className="inline-flex items-center gap-1.5 rounded-lg border border-navy/15 bg-white px-3 py-2 text-xs font-semibold text-navy transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>
    );
  }

  return (
    <>
      <header className="no-print sticky top-0 z-40 border-b border-navy/10 bg-cream/95 backdrop-blur-md">
      <div className="flex w-full items-center justify-between gap-3 px-3 py-3 sm:px-4 lg:px-5">
        <div className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-2.5">
          {location.pathname !== '/' && (
            <button
              type="button"
              onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
              aria-label="Go back"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-navy/15 bg-white text-navy shadow-sm transition hover:border-gold hover:bg-sand/50 active:scale-95 sm:h-10 sm:w-10 lg:hidden"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          )}
          <Link to="/" className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-navy text-gold shadow-sm sm:h-10 sm:w-10">
              <Hotel className="h-5 w-5" />
            </div>
            <div className="min-w-0 leading-tight">
              <span className="block truncate font-serif text-base font-bold tracking-tight text-navy sm:text-lg">
                Grand Horizon
              </span>
              <p className="truncate text-[9px] font-semibold uppercase tracking-[0.18em] text-gold-dark sm:text-[10px] sm:tracking-[0.2em]">
                Hotel & Dining
              </p>
            </div>
          </Link>
        </div>

        {/* Desktop Nav */}
        <nav className="hidden flex-1 items-center justify-center gap-7 lg:flex" aria-label="Main navigation">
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
        <div className="hidden shrink-0 items-center justify-end gap-3 lg:flex">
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
              {user.role !== 'customer' && (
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
        <div className="flex shrink-0 items-center gap-2 lg:hidden">
          <Link
            to="/cart"
            className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-navy/15 bg-white text-navy transition active:scale-95"
            aria-label="Shopping Cart"
          >
            <ShoppingBag className="h-5 w-5" />
            {itemCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-gold px-1 text-[11px] font-bold text-navy shadow-sm">
                {itemCount}
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-navy/15 bg-white text-navy transition active:scale-95"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>
    </header>

      {/* Mobile Slide-Over Drawer (portaled outside sticky/backdrop-blur header) */}
      {mobileOpen &&
        createPortal(
          <div className="no-print fixed inset-0 z-[100] lg:hidden" role="dialog" aria-modal="true" aria-label="Mobile menu">
            <div
              className="fixed inset-0 bg-navy/50 backdrop-blur-[2px]"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <div className="fixed inset-y-0 right-0 flex h-[100dvh] w-[84vw] max-w-xs flex-col bg-white shadow-2xl">
              <div className="flex shrink-0 items-center justify-between border-b border-navy/10 px-4 py-3.5">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy text-gold">
                    <Hotel className="h-4 w-4" />
                  </div>
                  <span className="font-serif text-base font-bold text-navy">Grand Horizon</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close menu"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-navy/70 hover:bg-sand"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-3 py-4">
                {isAuthenticated && (
                  <div className="mb-4 flex items-center gap-3 rounded-xl bg-sand/70 p-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-navy text-sm font-bold text-gold">
                      {user.name?.[0]?.toUpperCase() || 'U'}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-navy">{user.name}</p>
                      <p className="truncate text-xs font-medium text-gold-dark">{roleLabel(user.role)}</p>
                    </div>
                  </div>
                )}

                <p className="px-3.5 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-navy/45">
                  Explore
                </p>
                <nav className="space-y-1" aria-label="Mobile navigation">
                  <NavLink to="/" end onClick={() => setMobileOpen(false)} className={mobileNavLinkClass}>
                    <Hotel className="h-4 w-4 shrink-0 text-gold-dark" /> Home
                  </NavLink>
                  <NavLink to="/rooms" onClick={() => setMobileOpen(false)} className={mobileNavLinkClass}>
                    <BedDouble className="h-4 w-4 shrink-0 text-gold-dark" /> Rooms & Suites
                  </NavLink>
                  <NavLink to="/menu" onClick={() => setMobileOpen(false)} className={mobileNavLinkClass}>
                    <UtensilsCrossed className="h-4 w-4 shrink-0 text-gold-dark" /> Restaurant Menu
                  </NavLink>
                  <NavLink to="/reserve-table" onClick={() => setMobileOpen(false)} className={mobileNavLinkClass}>
                    <CalendarClock className="h-4 w-4 shrink-0 text-gold-dark" /> Table Reservation
                  </NavLink>
                  <NavLink to="/reviews" onClick={() => setMobileOpen(false)} className={mobileNavLinkClass}>
                    <Star className="h-4 w-4 shrink-0 text-gold-dark" /> Reviews
                  </NavLink>
                  <NavLink to="/about" onClick={() => setMobileOpen(false)} className={mobileNavLinkClass}>
                    <Info className="h-4 w-4 shrink-0 text-gold-dark" /> About Us
                  </NavLink>
                </nav>

                {isAuthenticated && (
                  <>
                    <p className="mt-5 px-3.5 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-navy/45">
                      Account
                    </p>
                    <div className="space-y-1">
                      {user.role !== 'customer' && (
                        <Link
                          to={roleDashboardPath(user.role)}
                          onClick={() => setMobileOpen(false)}
                          className="btn-gold mb-2 w-full justify-center"
                        >
                          <LayoutDashboard className="h-4 w-4" />
                          Open Staff Dashboard
                        </Link>
                      )}
                      <NavLink to="/profile" onClick={() => setMobileOpen(false)} className={mobileNavLinkClass}>
                        <User className="h-4 w-4 shrink-0 text-navy/60" /> My Profile (Stays, Orders &amp; Invoices)
                      </NavLink>
                    </div>
                  </>
                )}
              </div>

              <div className="shrink-0 border-t border-navy/10 bg-white p-3">
                {isAuthenticated ? (
                  <button
                    onClick={handleLogout}
                    className="btn-primary w-full justify-center bg-rose-700 hover:bg-rose-800"
                  >
                    <LogOut className="h-4 w-4" /> Sign Out
                  </button>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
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
          </div>,
          document.body
        )}
    </>
  );
};
