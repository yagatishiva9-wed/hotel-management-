import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  BedDouble,
  BellRing,
  CalendarCheck2,
  CalendarClock,
  ClipboardList,
  Plus,
  Receipt,
  Settings,
  Star,
  Trash2,
  UserCheck,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import { adminApi, reviewsApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import { formatCurrency, roleLabel } from '../utils/formatters';
import { DashboardLayout } from '../components/DashboardLayout';
import { AnalyticsPanel } from '../components/panels/AnalyticsPanel';
import { BookingsPanel } from '../components/panels/BookingsPanel';
import { RoomsManagerPanel } from '../components/panels/RoomsManagerPanel';
import { MenuManagerPanel } from '../components/panels/MenuManagerPanel';
import { OrdersPanel } from '../components/panels/OrdersPanel';
import { TablesPanel } from '../components/panels/TablesPanel';
import { RoomServicesPanel } from '../components/panels/RoomServicesPanel';
import { BillingPanel } from '../components/panels/BillingPanel';
import { StatusBadge } from '../components/StatusBadge';
import { StarRating } from '../components/StarRating';
import { Modal } from '../components/Modal';

const NAV_ITEMS = [
  { id: 'analytics', label: 'Analytics & Reports', icon: BarChart3 },
  { id: 'bookings', label: 'Room Bookings', icon: CalendarCheck2 },
  { id: 'rooms', label: 'Rooms & Suites', icon: BedDouble },
  { id: 'orders', label: 'Restaurant Orders', icon: ClipboardList },
  { id: 'menu', label: 'Menu & Categories', icon: UtensilsCrossed },
  { id: 'tables', label: 'Tables & Dining', icon: CalendarClock },
  { id: 'services', label: 'Room Services', icon: BellRing },
  { id: 'billing', label: 'Invoices & Payments', icon: Receipt },
  { id: 'staff', label: 'Staff Management', icon: UserCheck },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'reviews', label: 'Reviews', icon: Star },
  { id: 'settings', label: 'Tax & Coupons', icon: Settings },
];

export const AdminDashboard = () => {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('analytics');

  const [staff, setStaff] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [settings, setSettings] = useState(null);

  const [staffModalOpen, setStaffModalOpen] = useState(false);
  const [staffForm, setStaffForm] = useState({
    name: '',
    email: '',
    password: 'Password@123',
    phone: '',
    role: 'receptionist',
    employeeId: '',
    department: 'Front Desk',
    shift: 'Morning',
    salary: 45000,
  });

  const [couponForm, setCouponForm] = useState({
    code: '',
    discountType: 'percentage',
    discountValue: 10,
    minOrderAmount: 500,
    maxDiscountAmount: 1000,
  });

  const loadAdminTab = useCallback(async () => {
    try {
      if (activeTab === 'staff') {
        setStaff(await adminApi.getStaff());
      } else if (activeTab === 'customers') {
        setCustomers(await adminApi.getCustomers());
      } else if (activeTab === 'reviews') {
        setReviews(await reviewsApi.getAll());
      } else if (activeTab === 'settings') {
        setSettings(await adminApi.getSettings());
      }
    } catch (err) {
      toast.error(err.message);
    }
  }, [activeTab, toast]);

  useEffect(() => {
    loadAdminTab();
  }, [loadAdminTab]);

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    try {
      await adminApi.createStaff({ ...staffForm, salary: Number(staffForm.salary) });
      toast.success('Staff member created');
      setStaffModalOpen(false);
      setStaffForm({
        name: '',
        email: '',
        password: 'Password@123',
        phone: '',
        role: 'receptionist',
        employeeId: '',
        department: 'Front Desk',
        shift: 'Morning',
        salary: 45000,
      });
      loadAdminTab();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteStaff = async (id) => {
    try {
      await adminApi.deleteStaff(id);
      toast.success('Staff member removed');
      loadAdminTab();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleToggleCustomer = async (cust) => {
    try {
      await adminApi.toggleCustomerStatus(cust._id, !cust.isActive);
      toast.success(`Customer ${cust.isActive ? 'deactivated' : 'activated'}`);
      loadAdminTab();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteReview = async (id) => {
    try {
      await reviewsApi.remove(id);
      toast.success('Review removed');
      loadAdminTab();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      const updated = await adminApi.updateSettings({
        taxRate: Number(settings.taxRate),
        cancellationCutoffHours: Number(settings.cancellationCutoffHours),
        coupons: settings.coupons,
      });
      setSettings(updated);
      toast.success('Platform settings updated');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleAddCoupon = async (e) => {
    e.preventDefault();
    if (!couponForm.code.trim()) return;
    try {
      const updatedCoupons = [
        ...(settings.coupons || []),
        {
          ...couponForm,
          code: couponForm.code.trim().toUpperCase(),
          discountValue: Number(couponForm.discountValue),
          minOrderAmount: Number(couponForm.minOrderAmount),
          maxDiscountAmount: Number(couponForm.maxDiscountAmount),
          isActive: true,
        },
      ];
      const updated = await adminApi.updateSettings({ coupons: updatedCoupons });
      setSettings(updated);
      setCouponForm({
        code: '',
        discountType: 'percentage',
        discountValue: 10,
        minOrderAmount: 500,
        maxDiscountAmount: 1000,
      });
      toast.success('Coupon added');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleRemoveCoupon = async (code) => {
    try {
      const updated = await adminApi.updateSettings({
        coupons: settings.coupons.filter((c) => c.code !== code),
      });
      setSettings(updated);
      toast.success('Coupon removed');
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <DashboardLayout
      title="Executive Administration"
      subtitle="Unified oversight across hospitality, dining, staff, finances, and system settings."
      navItems={NAV_ITEMS}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
    >
      {activeTab === 'analytics' && <AnalyticsPanel />}
      {activeTab === 'bookings' && <BookingsPanel />}
      {activeTab === 'rooms' && <RoomsManagerPanel />}
      {activeTab === 'orders' && <OrdersPanel />}
      {activeTab === 'menu' && <MenuManagerPanel />}
      {activeTab === 'tables' && <TablesPanel />}
      {activeTab === 'services' && <RoomServicesPanel />}
      {activeTab === 'billing' && <BillingPanel />}

      {activeTab === 'staff' && (
        <div className="card-surface space-y-5 p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-serif text-lg font-bold text-navy sm:text-xl">
              Staff Directory ({staff.length})
            </h2>
            <button
              type="button"
              onClick={() => setStaffModalOpen(true)}
              className="btn-primary py-2 text-xs"
            >
              <Plus className="h-4 w-4" /> Add Staff Member
            </button>
          </div>
          <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead>
                <tr className="border-b border-navy/10 text-xs uppercase text-navy/55 whitespace-nowrap">
                  <th className="py-2.5 pr-4">Emp ID</th>
                  <th className="py-2.5 px-4">Name</th>
                  <th className="py-2.5 px-4">Role</th>
                  <th className="py-2.5 px-4">Department & Shift</th>
                  <th className="py-2.5 px-4">Salary</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 pl-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy/10">
                {staff.map((s) => (
                  <tr key={s._id}>
                    <td className="py-3 pr-4 font-semibold text-navy">{s.employeeId}</td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-navy">{s.user?.name}</p>
                      <p className="text-xs text-navy/55">{s.user?.email}</p>
                    </td>
                    <td className="py-3 px-4">{roleLabel(s.role)}</td>
                    <td className="py-3 px-4 text-xs text-navy/75">
                      {s.department} • {s.shift}
                    </td>
                    <td className="py-3 px-4 font-medium">{formatCurrency(s.salary)}</td>
                    <td className="py-3 px-4">
                      <StatusBadge status={s.status} />
                    </td>
                    <td className="py-3 pl-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteStaff(s._id)}
                        className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'customers' && (
        <div className="card-surface p-4 sm:p-6">
          <h2 className="font-serif text-lg font-bold text-navy sm:text-xl">
            Registered Guests ({customers.length})
          </h2>
          <div className="-mx-4 mt-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <table className="w-full min-w-[580px] text-left text-sm">
              <thead>
                <tr className="border-b border-navy/10 text-xs uppercase text-navy/55 whitespace-nowrap">
                  <th className="py-2.5 pr-4">Name</th>
                  <th className="py-2.5 px-4">Email</th>
                  <th className="py-2.5 px-4">Phone</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 pl-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy/10">
                {customers.map((c) => (
                  <tr key={c._id}>
                    <td className="py-3 pr-4 font-semibold text-navy">{c.name}</td>
                    <td className="py-3 px-4">{c.email}</td>
                    <td className="py-3 px-4 text-navy/70">{c.phone || '—'}</td>
                    <td className="py-3 px-4">
                      <StatusBadge status={c.isActive ? 'active' : 'inactive'} />
                    </td>
                    <td className="py-3 pl-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggleCustomer(c)}
                        className="btn-outline py-1 px-3 text-xs"
                      >
                        {c.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'reviews' && (
        <div className="card-surface space-y-4 p-4 sm:p-6">
          <h2 className="font-serif text-lg font-bold text-navy sm:text-xl">
            Guest Reviews Moderation ({reviews.length})
          </h2>
          <div className="divide-y divide-navy/10">
            {reviews.map((rev) => (
              <div key={rev._id} className="flex flex-wrap items-start justify-between gap-4 py-4">
                <div>
                  <div className="flex items-center gap-2">
                    <StarRating rating={rev.rating} />
                    <span className="text-xs font-semibold uppercase text-gold-dark">
                      {rev.targetType === 'room' ? rev.room?.title : rev.foodItem?.name}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-navy">{rev.title}</p>
                  <p className="text-sm text-navy/75">{rev.comment}</p>
                  <p className="mt-1 text-xs text-navy/50">By {rev.user?.name}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteReview(rev._id)}
                  className="btn-outline py-1 px-2.5 text-xs border-rose-200 text-rose-700"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'settings' && settings && (
        <div className="grid gap-6 sm:gap-8 lg:grid-cols-2">
          <form onSubmit={handleSaveSettings} className="card-surface h-fit space-y-4 p-4 sm:p-6">
            <h2 className="font-serif text-xl font-bold text-navy">Billing & Cancellation Policy</h2>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
                GST / Tax Rate (%)
              </label>
              <input
                type="number"
                min="0"
                max="50"
                step="0.5"
                value={settings.taxRate}
                onChange={(e) => setSettings({ ...settings, taxRate: e.target.value })}
                className="input-field mt-1"
              />
              <p className="mt-1 text-xs text-navy/60">
                Split equally: CGST ({Number(settings.taxRate || 0) / 2}%) + SGST ({Number(settings.taxRate || 0) / 2}%) = Total GST ({Number(settings.taxRate || 0)}%).
              </p>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
                Free Cancellation Cutoff (Hours Before Check-in)
              </label>
              <input
                type="number"
                min="0"
                value={settings.cancellationCutoffHours}
                onChange={(e) =>
                  setSettings({ ...settings, cancellationCutoffHours: e.target.value })
                }
                className="input-field mt-1"
              />
            </div>
            <button type="submit" className="btn-primary">
              Save Policy Settings
            </button>
          </form>

          <div className="card-surface space-y-5 p-4 sm:p-6">
            <h2 className="font-serif text-lg font-bold text-navy sm:text-xl">Active Promotional Coupons</h2>
            <div className="space-y-2.5">
              {settings.coupons?.map((c) => (
                <div
                  key={c.code}
                  className="flex items-center justify-between gap-3 rounded-xl border border-navy/10 bg-cream/60 px-3.5 py-3 sm:px-4"
                >
                  <div>
                    <span className="font-bold text-navy">{c.code}</span>
                    <p className="text-xs text-navy/65">
                      {c.discountType === 'percentage'
                        ? `${c.discountValue}% off (max ${formatCurrency(c.maxDiscountAmount)})`
                        : `${formatCurrency(c.discountValue)} flat off`}{' '}
                      • Min order {formatCurrency(c.minOrderAmount)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveCoupon(c.code)}
                    className="text-rose-600 hover:text-rose-800"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddCoupon} className="border-t border-navy/10 pt-4 space-y-3">
              <h3 className="text-sm font-semibold text-navy">Add New Coupon</h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  placeholder="Code (e.g. LUXURY20)"
                  value={couponForm.code}
                  onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value })}
                  className="input-field"
                />
                <select
                  value={couponForm.discountType}
                  onChange={(e) => setCouponForm({ ...couponForm, discountType: e.target.value })}
                  className="input-field"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed (INR)</option>
                </select>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  type="number"
                  required
                  min="1"
                  placeholder="Value"
                  value={couponForm.discountValue}
                  onChange={(e) => setCouponForm({ ...couponForm, discountValue: e.target.value })}
                  className="input-field"
                />
                <input
                  type="number"
                  min="0"
                  placeholder="Min Order"
                  value={couponForm.minOrderAmount}
                  onChange={(e) =>
                    setCouponForm({ ...couponForm, minOrderAmount: e.target.value })
                  }
                  className="input-field"
                />
                <input
                  type="number"
                  min="0"
                  placeholder="Max Cap"
                  value={couponForm.maxDiscountAmount}
                  onChange={(e) =>
                    setCouponForm({ ...couponForm, maxDiscountAmount: e.target.value })
                  }
                  className="input-field"
                />
              </div>
              <button type="submit" className="btn-gold w-full py-2 text-xs">
                Add Coupon
              </button>
            </form>
          </div>
        </div>
      )}

      <Modal
        isOpen={staffModalOpen}
        onClose={() => setStaffModalOpen(false)}
        title="Add Staff Member"
      >
        <form onSubmit={handleCreateStaff} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              placeholder="Employee ID (e.g. EMP-005)"
              value={staffForm.employeeId}
              onChange={(e) => setStaffForm({ ...staffForm, employeeId: e.target.value })}
              className="input-field"
            />
            <select
              value={staffForm.role}
              onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })}
              className="input-field"
            >
              <option value="receptionist">Receptionist</option>
              <option value="restaurant_manager">Restaurant Manager</option>
              <option value="kitchen_staff">Kitchen Staff</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <input
            type="text"
            required
            placeholder="Full Name"
            value={staffForm.name}
            onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })}
            className="input-field"
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="email"
              required
              placeholder="Email"
              value={staffForm.email}
              onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
              className="input-field"
            />
            <input
              type="password"
              required
              placeholder="Initial Password"
              value={staffForm.password}
              onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              placeholder="Department"
              value={staffForm.department}
              onChange={(e) => setStaffForm({ ...staffForm, department: e.target.value })}
              className="input-field"
            />
            <select
              value={staffForm.shift}
              onChange={(e) => setStaffForm({ ...staffForm, shift: e.target.value })}
              className="input-field"
            >
              {['Morning', 'Afternoon', 'Night', 'Flexible'].map((sh) => (
                <option key={sh} value={sh}>
                  {sh}
                </option>
              ))}
            </select>
            <input
              type="number"
              min="0"
              placeholder="Salary"
              value={staffForm.salary}
              onChange={(e) => setStaffForm({ ...staffForm, salary: e.target.value })}
              className="input-field"
            />
          </div>
          <button type="submit" className="btn-primary w-full py-2.5">
            Create Staff Account
          </button>
        </form>
      </Modal>
    </DashboardLayout>
  );
};
