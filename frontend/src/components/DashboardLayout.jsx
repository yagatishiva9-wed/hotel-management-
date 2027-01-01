import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Hotel,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { roleLabel } from '../utils/formatters';

export const DashboardLayout = ({ title, subtitle, navItems, activeTab, onSelectTab, children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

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

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isAdmin = user?.role === 'admin';

  return (
    <div className="flex h-[100dvh] overflow-hidden bg-cream print:h-auto print:overflow-visible">
      {/* Desktop Sidebar (fixed to viewport so only the right content scrolls) */}
      <aside
        className={`no-print hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:h-screen shrink-0 flex-col bg-navy text-cream transition-all duration-200 ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div
          className={`flex border-b border-white/10 ${
            collapsed
              ? 'flex-col items-center justify-center gap-2 px-2 py-3.5'
              : 'items-center justify-between px-4 py-4'
          }`}
        >
          <Link
            to={isAdmin ? '/admin' : '/'}
            title="Grand Horizon"
            className="flex shrink-0 items-center gap-2.5 overflow-hidden"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gold text-navy shadow-sm">
              <Hotel className="h-5 w-5" />
            </div>
            {!collapsed && (
              <div className="truncate">
                <span className="font-serif text-base font-bold text-white">Grand Horizon</span>
                <p className="text-[10px] uppercase tracking-widest text-gold">Operations</p>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/15 text-cream/80 transition hover:border-gold/50 hover:bg-white/10 hover:text-white"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <nav className="sidebar-scroll flex-1 space-y-1 overflow-y-auto p-3" aria-label="Dashboard sections">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                title={collapsed ? item.label : undefined}
                onClick={() => onSelectTab(item.id)}
                className={`flex w-full items-center rounded-xl py-2.5 text-sm font-medium transition ${
                  collapsed ? 'justify-center px-0' : 'gap-3 px-3'
                } ${
                  active
                    ? 'bg-gold text-navy font-semibold shadow-sm'
                    : 'text-cream/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3 space-y-2">
          {isAdmin && (
            <Link
              to="/"
              title={collapsed ? 'View Customer Page' : undefined}
              className={`flex items-center rounded-xl py-2 text-sm text-cream/85 hover:bg-white/10 hover:text-white ${
                collapsed ? 'justify-center px-0' : 'gap-3 px-3'
              }`}
            >
              <Eye className="h-4 w-4 shrink-0 text-gold" />
              {!collapsed && <span>View Customer Page</span>}
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            title={collapsed ? 'Sign Out' : undefined}
            className={`flex w-full items-center rounded-xl py-2 text-sm text-rose-300 hover:bg-rose-500/20 ${
              collapsed ? 'justify-center px-0' : 'gap-3 px-3'
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div
        className={`flex h-full flex-1 flex-col min-w-0 overflow-hidden transition-all duration-200 print:h-auto print:overflow-visible print:pl-0 ${
          collapsed ? 'lg:pl-20' : 'lg:pl-64'
        }`}
      >
        <header className="no-print shrink-0 z-30 flex items-center justify-between gap-3 border-b border-navy/10 bg-white/95 px-3.5 py-3 backdrop-blur-md sm:px-8 sm:py-3.5">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-navy/15 text-navy active:scale-95 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-serif text-lg font-bold text-navy sm:text-2xl">{title}</h1>
              {subtitle && <p className="line-clamp-1 text-[11px] text-navy/60 sm:text-sm">{subtitle}</p>}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {isAdmin && (
              <Link
                to="/"
                className="btn-outline py-1.5 text-xs"
              >
                <Eye className="h-3.5 w-3.5 text-gold-dark" />
                <span className="hidden sm:inline">View Customer Page</span>
                <span className="sm:hidden">Preview</span>
              </Link>
            )}
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-navy">{user?.name}</p>
              <p className="text-xs font-medium text-gold-dark">{roleLabel(user?.role)}</p>
            </div>
            <Link
              to="/profile"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-navy text-sm font-bold text-gold sm:h-10 sm:w-10"
            >
              {user?.name?.[0]?.toUpperCase() || 'U'}
            </Link>
          </div>
        </header>

        {/* Mobile drawer (portaled to body to avoid stacking/clipping issues) */}
        {mobileOpen &&
          createPortal(
            <div className="no-print fixed inset-0 z-[100] flex lg:hidden" role="dialog" aria-modal="true" aria-label="Operations navigation">
              <div className="flex h-[100dvh] w-[82vw] max-w-xs flex-col bg-navy text-cream shadow-2xl">
                <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-4 py-3.5">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gold text-navy">
                      <Hotel className="h-4 w-4" />
                    </div>
                    <div>
                      <span className="block font-serif text-base font-bold text-white leading-tight">Grand Horizon</span>
                      <span className="text-[9px] uppercase tracking-widest text-gold">Operations</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    aria-label="Close navigation"
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-cream/70 hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="shrink-0 border-b border-white/10 px-4 py-3">
                  <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
                  <p className="truncate text-xs text-gold">{roleLabel(user?.role)}</p>
                </div>

                <div className="sidebar-scroll flex-1 space-y-1 overflow-y-auto p-3 pr-2">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onSelectTab(item.id);
                          setMobileOpen(false);
                        }}
                        className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition ${
                          activeTab === item.id
                            ? 'bg-gold text-navy font-semibold shadow-sm'
                            : 'text-cream/85 hover:bg-white/10'
                        }`}
                      >
                        <Icon className="h-5 w-5 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="shrink-0 space-y-1.5 border-t border-white/10 p-3">
                  {isAdmin && (
                    <Link
                      to="/"
                      onClick={() => setMobileOpen(false)}
                      className="flex min-h-[42px] items-center gap-3 rounded-xl px-3.5 py-2 text-sm text-cream/85 hover:bg-white/10"
                    >
                      <Eye className="h-4 w-4 shrink-0 text-gold" /> View Customer Page
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex min-h-[42px] w-full items-center gap-3 rounded-xl px-3.5 py-2 text-sm text-rose-300 hover:bg-rose-500/20"
                  >
                    <LogOut className="h-4 w-4 shrink-0" /> Sign Out
                  </button>
                </div>
              </div>
              <div className="flex-1 bg-navy/55 backdrop-blur-[2px]" onClick={() => setMobileOpen(false)} />
            </div>,
            document.body
          )}

        <main className="flex-1 overflow-y-auto overscroll-contain p-3.5 sm:p-6 lg:p-8 print:overflow-visible">{children}</main>
      </div>
    </div>
  );
};
