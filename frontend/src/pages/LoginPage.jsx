import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Hotel, Lock, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { roleDashboardPath } from '../utils/formatters';

const DEMO_ACCOUNTS = [
  { label: 'Customer', email: 'customer@grandhorizon.com' },
  { label: 'Admin', email: 'admin@grandhorizon.com' },
  { label: 'Manager', email: 'manager@grandhorizon.com' },
  { label: 'Receptionist', email: 'reception@grandhorizon.com' },
  { label: 'Kitchen', email: 'kitchen@grandhorizon.com' },
];

export const LoginPage = () => {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const next = {};
    if (!form.email.trim()) next.email = 'Email is required';
    if (!form.password) next.password = 'Password is required';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      const user = await login(form);
      toast.success(`Welcome back, ${user.name}!`);
      const redirectTo = location.state?.from?.pathname;
      if (redirectTo && user.role === 'customer') {
        navigate(redirectTo, { replace: true });
      } else {
        navigate(roleDashboardPath(user.role), { replace: true });
      }
    } catch (err) {
      toast.error(err.message);
      setErrors({ form: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-8 sm:py-12">
      <div className="card-surface w-full p-5 sm:p-8">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-navy text-gold">
            <Hotel className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-serif text-3xl font-bold text-navy">Welcome Back</h1>
          <p className="mt-1 text-sm text-navy/60">
            Sign in to manage your stays, orders, or staff operations.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          {errors.form && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {errors.form}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-navy/70">
              Email Address
            </label>
            <div className="relative mt-1.5">
              <Mail className="absolute left-3 top-3.5 h-4 w-4 text-navy/40 sm:top-3" />
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                className="input-field pl-10"
              />
            </div>
            {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-navy/70">
              Password
            </label>
            <div className="relative mt-1.5">
              <Lock className="absolute left-3 top-3.5 h-4 w-4 text-navy/40 sm:top-3" />
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••"
                className="input-field pl-10"
              />
            </div>
            {errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password}</p>}
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
            {submitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 border-t border-navy/10 pt-5">
          <p className="text-center text-xs font-semibold uppercase tracking-wider text-navy/50">
            Quick Fill Demo Accounts (Password@123)
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => setForm({ email: acc.email, password: 'Password@123' })}
                className="rounded-lg border border-navy/15 bg-sand/60 px-2.5 py-1 text-xs font-medium text-navy hover:border-gold hover:bg-gold/20"
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-navy/70">
          New to Grand Horizon?{' '}
          <Link to="/register" className="font-semibold text-gold-dark hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
};
