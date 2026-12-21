import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, KeyRound, User } from 'lucide-react';
import { authApi, invoicesApi, paymentsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDateTime, roleLabel } from '../utils/formatters';
import { StatusBadge } from '../components/StatusBadge';

export const ProfilePage = () => {
  const { user, refreshProfile } = useAuth();
  const toast = useToast();

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    address: user?.address || '',
  });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [invoices, setInvoices] = useState([]);
  const [payments, setPayments] = useState([]);
  const [saving, setSaving] = useState(false);

  const loadBilling = useCallback(async () => {
    try {
      const [invs, pays] = await Promise.all([invoicesApi.getMy(), paymentsApi.getMy()]);
      setInvoices(invs);
      setPayments(pays);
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
    loadBilling();
  }, [user, loadBilling]);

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

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div>
        <h1 className="font-serif text-3xl font-bold text-navy">My Profile & Billing</h1>
        <p className="mt-1 text-sm text-navy/60">
          Manage your account details, printable tax invoices, and Razorpay receipts.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <form onSubmit={handleProfileSave} className="card-surface p-6 space-y-4">
          <div className="flex items-center gap-2">
            <User className="h-5 w-5 text-gold-dark" />
            <h2 className="font-serif text-xl font-bold text-navy">Account Information</h2>
          </div>
          <div className="rounded-lg bg-sand/60 px-3.5 py-2 text-xs text-navy/75">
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
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>

        <form onSubmit={handlePasswordChange} className="card-surface p-6 space-y-4 h-fit">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-gold-dark" />
            <h2 className="font-serif text-xl font-bold text-navy">Security & Password</h2>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
              Current Password
            </label>
            <input
              type="password"
              required
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
              className="input-field mt-1"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
              New Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={pwForm.newPassword}
              onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
              className="input-field mt-1"
            />
          </div>
          <button type="submit" className="btn-outline">
            Update Password
          </button>
        </form>
      </div>

      {/* Invoices */}
      <div className="card-surface p-6">
        <h2 className="font-serif text-xl font-bold text-navy">My Invoices</h2>
        {invoices.length === 0 ? (
          <p className="mt-3 text-sm text-navy/60">No invoices generated yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-navy/10 text-xs uppercase text-navy/55">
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
      <div className="card-surface p-6">
        <h2 className="font-serif text-xl font-bold text-navy">Payment Transactions</h2>
        {payments.length === 0 ? (
          <p className="mt-3 text-sm text-navy/60">No payment records yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-navy/10 text-xs uppercase text-navy/55">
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
    </div>
  );
};
