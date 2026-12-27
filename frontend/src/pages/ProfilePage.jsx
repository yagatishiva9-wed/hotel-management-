import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BedDouble,
  CalendarClock,
  FileText,
  KeyRound,
  User,
  UtensilsCrossed,
} from 'lucide-react';
import {
  authApi,
  bookingsApi,
  invoicesApi,
  ordersApi,
  paymentsApi,
  tablesApi,
} from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  roleLabel,
} from '../utils/formatters';
import { StatusBadge } from '../components/StatusBadge';
import { PasswordInput } from '../components/PasswordInput';

export const ProfilePage = () => {
  const { user, refreshProfile } = useAuth();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState('profile');
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    address: user?.address || '',
  });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [invoices, setInvoices] = useState([]);
  const [payments, setPayments] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [orders, setOrders] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [saving, setSaving] = useState(false);

  const loadAccountData = useCallback(async () => {
    try {
      const [invs, pays, bks, ords, resvs] = await Promise.all([
        invoicesApi.getMy(),
        paymentsApi.getMy(),
        bookingsApi.getMy(),
        ordersApi.getMy(),
        tablesApi.getMyBookings(),
      ]);
      setInvoices(invs);
      setPayments(pays);
      setBookings(bks);
      setOrders(ords);
      setReservations(resvs);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name || '',
        phone: user.phone || '',
        address: user.address || '',
      });
    }
    loadAccountData();
  }, [user, loadAccountData]);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await authApi.updateProfile(profileForm);
      await refreshProfile();
      toast.success('Profile updated successfully');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    try {
      await authApi.changePassword(pwForm);
      toast.success('Password changed successfully');
      setPwForm({ currentPassword: '', newPassword: '' });
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleCancelReservation = async (id) => {
    try {
      await tablesApi.updateBookingStatus(id, 'Cancelled');
      toast.success('Reservation cancelled');
      loadAccountData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const tabs = [
    { id: 'profile', label: 'Profile & Billing', icon: User },
    { id: 'stays', label: 'My Stays', icon: BedDouble, count: bookings.length },
    { id: 'orders', label: 'My Orders', icon: UtensilsCrossed, count: orders.length },
    {
      id: 'reservations',
      label: 'Table Reservations',
      icon: CalendarClock,
      count: reservations.length,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-7 sm:space-y-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold text-navy sm:text-3xl">My Profile</h1>
          <p className="mt-1 text-sm text-navy/60">
            Manage your account, stays, dining orders, table reservations, and tax invoices.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to="/my-bookings" className="btn-outline py-2 text-xs">
            <BedDouble className="h-4 w-4 text-gold-dark" /> Manage Stays
          </Link>
          <Link to="/my-orders" className="btn-outline py-2 text-xs">
            <UtensilsCrossed className="h-4 w-4 text-gold-dark" /> Track Orders
          </Link>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto border-b border-navy/10 px-4 pb-3 sm:mx-0 sm:px-0">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                active
                  ? 'bg-navy text-gold shadow-sm'
                  : 'border border-navy/15 bg-white text-navy/75 hover:border-navy hover:text-navy'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    active ? 'bg-gold/20 text-gold' : 'bg-sand text-navy/70'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB: My Stays */}
      {activeTab === 'stays' && (
        <div className="card-surface p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl font-bold text-navy">My Stays & Room Bookings</h2>
              <p className="mt-0.5 text-xs text-navy/60">
                Open full stay management to pay bills, request room service, or view combined invoices.
              </p>
            </div>
            <Link to="/my-bookings" className="btn-primary py-2 text-xs">
              Open Full Stays Page <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {bookings.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-navy/15 p-8 text-center">
              <BedDouble className="mx-auto h-9 w-9 text-navy/30" />
              <p className="mt-2 font-serif text-lg font-semibold text-navy">No Stays Yet</p>
              <p className="mt-1 text-sm text-navy/60">Browse our suites to plan your next visit.</p>
              <Link to="/rooms" className="btn-gold mt-4 py-2 text-xs">
                Explore Rooms
              </Link>
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {bookings.map((b) => (
                <div
                  key={b._id}
                  className="flex flex-col gap-3 rounded-xl border border-navy/10 bg-cream/40 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-navy">{b.bookingNumber}</span>
                      <StatusBadge status={b.status} />
                      <StatusBadge status={b.paymentStatus} />
                    </div>
                    <p className="mt-1 font-serif text-base font-bold text-navy">
                      {b.room?.title} (Room {b.room?.roomNumber})
                    </p>
                    <p className="text-xs text-navy/65">
                      {formatDate(b.checkIn)} → {formatDate(b.checkOut)} • {b.nights} night(s) •{' '}
                      {b.guests} guest(s)
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end sm:gap-1.5">
                    <span className="text-base font-bold text-navy">
                      {formatCurrency(b.totalAmount)}
                    </span>
                    <Link
                      to="/my-bookings"
                      className="text-xs font-semibold text-gold-dark hover:underline"
                    >
                      Manage Stay →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: My Orders */}
      {activeTab === 'orders' && (
        <div className="card-surface p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl font-bold text-navy">My Food & Dining Orders</h2>
              <p className="mt-0.5 text-xs text-navy/60">
                Track kitchen progress, settle bills, or manage active orders.
              </p>
            </div>
            <Link to="/my-orders" className="btn-primary py-2 text-xs">
              Open Full Orders Page <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {orders.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-navy/15 p-8 text-center">
              <UtensilsCrossed className="mx-auto h-9 w-9 text-navy/30" />
              <p className="mt-2 font-serif text-lg font-semibold text-navy">No Food Orders Yet</p>
              <p className="mt-1 text-sm text-navy/60">Explore our culinary menu to place an order.</p>
              <Link to="/menu" className="btn-gold mt-4 py-2 text-xs">
                Browse Menu
              </Link>
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {orders.map((ord) => (
                <div
                  key={ord._id}
                  className="flex flex-col gap-3 rounded-xl border border-navy/10 bg-cream/40 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-navy">{ord.orderNumber}</span>
                      <StatusBadge status={ord.status} />
                      <StatusBadge status={ord.paymentStatus} />
                      <span className="rounded bg-sand px-2 py-0.5 text-[10px] font-semibold uppercase text-navy/70">
                        {ord.orderType.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-navy/75">
                      {ord.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                    </p>
                    <p className="mt-0.5 text-[11px] text-navy/55">
                      {formatDateTime(ord.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end sm:gap-1.5">
                    <span className="text-base font-bold text-navy">
                      {formatCurrency(ord.totalAmount)}
                    </span>
                    <Link
                      to="/my-orders"
                      className="text-xs font-semibold text-gold-dark hover:underline"
                    >
                      Track Order →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: Table Reservations */}
      {activeTab === 'reservations' && (
        <div className="card-surface p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl font-bold text-navy">My Table Reservations</h2>
              <p className="mt-0.5 text-xs text-navy/60">
                Upcoming and past reservations across our signature restaurants.
              </p>
            </div>
            <Link to="/reserve-table" className="btn-gold py-2 text-xs">
              Reserve a Table <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {reservations.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-navy/15 p-8 text-center">
              <CalendarClock className="mx-auto h-9 w-9 text-navy/30" />
              <p className="mt-2 font-serif text-lg font-semibold text-navy">
                No Table Reservations Yet
              </p>
              <p className="mt-1 text-sm text-navy/60">
                Pick a restaurant and reserve your preferred dining slot.
              </p>
              <Link to="/reserve-table" className="btn-primary mt-4 py-2 text-xs">
                Choose a Restaurant
              </Link>
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {reservations.map((r) => (
                <div
                  key={r._id}
                  className="flex flex-col gap-3 rounded-xl border border-navy/10 bg-cream/40 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-navy">{r.reservationNumber}</span>
                      <StatusBadge status={r.status} />
                    </div>
                    <p className="mt-1 font-serif text-base font-bold text-navy">
                      {r.restaurant?.name || 'Grand Horizon Dining'}
                    </p>
                    <p className="text-xs text-navy/70">
                      {formatDate(r.reservationDate)} at {r.timeSlot} • Table {r.table?.tableNumber}{' '}
                      ({r.table?.location}) • {r.partySize} guest(s)
                    </p>
                  </div>
                  {['Pending', 'Confirmed'].includes(r.status) && (
                    <button
                      type="button"
                      onClick={() => handleCancelReservation(r._id)}
                      className="btn-outline border-rose-200 py-1.5 text-xs text-rose-700 hover:bg-rose-50"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: Profile & Billing */}
      {activeTab === 'profile' && (
        <>
          <div className="grid gap-6 sm:gap-8 lg:grid-cols-2">
            <form onSubmit={handleProfileSave} className="card-surface space-y-4 p-4 sm:p-6">
              <div className="flex items-center gap-2">
                <User className="h-5 w-5 text-gold-dark" />
                <h2 className="font-serif text-xl font-bold text-navy">Account Information</h2>
              </div>
              <div className="break-words rounded-lg bg-sand/60 px-3.5 py-2 text-xs text-navy/75">
                Email: <strong>{user?.email}</strong> • Role: <strong>{roleLabel(user?.role)}</strong>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
                  Phone
                </label>
                <input
                  type="text"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
                  Address
                </label>
                <input
                  type="text"
                  value={profileForm.address}
                  onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                  className="input-field mt-1"
                />
              </div>
              <button type="submit" disabled={saving} className="btn-primary w-full sm:w-auto">
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </form>

            <form onSubmit={handlePasswordChange} className="card-surface h-fit space-y-4 p-4 sm:p-6">
              <div className="flex items-center gap-2">
                <KeyRound className="h-5 w-5 text-gold-dark" />
                <h2 className="font-serif text-xl font-bold text-navy">Security & Password</h2>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
                  Current Password
                </label>
                <PasswordInput
                  wrapperClassName="mt-1"
                  required
                  value={pwForm.currentPassword}
                  onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                  autoComplete="current-password"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
                  New Password
                </label>
                <PasswordInput
                  wrapperClassName="mt-1"
                  required
                  minLength={6}
                  value={pwForm.newPassword}
                  onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                  autoComplete="new-password"
                />
              </div>
              <button type="submit" className="btn-outline w-full sm:w-auto">
                Update Password
              </button>
            </form>
          </div>

          {/* Invoices */}
          <div className="card-surface p-4 sm:p-6">
            <h2 className="font-serif text-xl font-bold text-navy">My Invoices</h2>
            {invoices.length === 0 ? (
              <p className="mt-3 text-sm text-navy/60">No invoices generated yet.</p>
            ) : (
              <div className="-mx-4 mt-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead>
                    <tr className="whitespace-nowrap border-b border-navy/10 text-xs uppercase text-navy/55">
                      <th className="py-2.5 pr-4">Invoice #</th>
                      <th className="py-2.5 px-4">Type</th>
                      <th className="py-2.5 px-4">Date</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-4 text-right">Amount</th>
                      <th className="py-2.5 pl-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-navy/10">
                    {invoices.map((inv) => (
                      <tr key={inv._id}>
                        <td className="py-3 pr-4 font-semibold text-navy">{inv.invoiceNumber}</td>
                        <td className="py-3 px-4 capitalize text-navy/75">
                          {inv.invoiceType.replace('_', ' ')}
                        </td>
                        <td className="py-3 px-4 text-navy/70">{formatDateTime(inv.issuedAt)}</td>
                        <td className="py-3 px-4">
                          <StatusBadge status={inv.paymentStatus} />
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-navy">
                          {formatCurrency(inv.totalAmount)}
                        </td>
                        <td className="py-3 pl-4 text-right">
                          <Link
                            to={`/invoices/${inv._id}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-gold-dark hover:underline"
                          >
                            <FileText className="h-3.5 w-3.5" /> View / Print
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Payments */}
          <div className="card-surface p-4 sm:p-6">
            <h2 className="font-serif text-xl font-bold text-navy">Payment Transactions</h2>
            {payments.length === 0 ? (
              <p className="mt-3 text-sm text-navy/60">No payment records yet.</p>
            ) : (
              <div className="-mx-4 mt-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                <table className="w-full min-w-[580px] text-left text-sm">
                  <thead>
                    <tr className="whitespace-nowrap border-b border-navy/10 text-xs uppercase text-navy/55">
                      <th className="py-2.5 pr-4">Razorpay Order</th>
                      <th className="py-2.5 px-4">Payment ID</th>
                      <th className="py-2.5 px-4">Type</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 pl-4 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-navy/10">
                    {payments.map((p) => (
                      <tr key={p._id}>
                        <td className="py-3 pr-4 font-mono text-xs text-navy">{p.razorpayOrderId}</td>
                        <td className="py-3 px-4 font-mono text-xs text-navy/70">
                          {p.razorpayPaymentId || '—'}
                        </td>
                        <td className="py-3 px-4 capitalize text-navy/75">
                          {p.referenceType.replace('_', ' ')}
                        </td>
                        <td className="py-3 px-4">
                          <StatusBadge status={p.status} />
                        </td>
                        <td className="py-3 pl-4 text-right font-semibold text-navy">
                          {formatCurrency(p.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
