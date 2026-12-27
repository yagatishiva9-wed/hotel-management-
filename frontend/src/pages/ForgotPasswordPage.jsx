import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, KeyRound, Lock, Mail } from 'lucide-react';
import { authApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import { PasswordInput } from '../components/PasswordInput';

export const ForgotPasswordPage = () => {
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialToken = searchParams.get('token') || '';

  const [step, setStep] = useState(initialToken ? 'reset' : 'request');
  const [email, setEmail] = useState('');
  const [token, setToken] = useState(initialToken);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [expiresIn, setExpiresIn] = useState(15);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleRequestReset = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await authApi.forgotPassword({ email: email.trim() });
      setToken(data.resetToken || '');
      if (data.expiresInMinutes) setExpiresIn(data.expiresInMinutes);
      setStep('reset');
      toast.success('Reset token generated. Set your new password below.');
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');

    if (!token.trim()) {
      setError('Reset token is required.');
      return;
    }
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await authApi.resetPassword({ token: token.trim(), newPassword });
      toast.success('Password reset successful! Please sign in.');
      navigate('/login', { replace: true });
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-8 sm:py-12">
      <div className="card-surface w-full p-5 sm:p-8">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-navy text-gold">
            <KeyRound className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-serif text-3xl font-bold text-navy">
            {step === 'request' ? 'Forgot Password' : 'Reset Password'}
          </h1>
          <p className="mt-1 text-sm text-navy/60">
            {step === 'request'
              ? 'Enter your account email to generate a password reset token.'
              : 'Choose a new password for your Grand Horizon account.'}
          </p>
        </div>

        {step === 'request' ? (
          <form onSubmit={handleRequestReset} className="mt-6 space-y-4" noValidate>
            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-navy/70">
                Email Address
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy/40" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="input-field pl-10"
                />
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              {submitting ? 'Generating Reset Token...' : 'Continue'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="mt-6 space-y-4" noValidate>
            <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <div>
                <p className="font-semibold">Reset token active ({expiresIn} min)</p>
                {email && <p className="mt-0.5 text-emerald-700">Account: {email}</p>}
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-navy/70">
                Reset Token
              </label>
              <input
                type="text"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Paste reset token"
                className="input-field mt-1.5 font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-navy/70">
                New Password
              </label>
              <PasswordInput
                icon={Lock}
                wrapperClassName="mt-1.5"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 6 characters"
                autoComplete="new-password"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-navy/70">
                Confirm New Password
              </label>
              <PasswordInput
                icon={Lock}
                wrapperClassName="mt-1.5"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                autoComplete="new-password"
              />
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              {submitting ? 'Resetting Password...' : 'Reset Password'}
            </button>

            <button
              type="button"
              onClick={() => {
                setStep('request');
                setError('');
              }}
              className="btn-outline w-full py-2.5 text-xs"
            >
              Use a Different Email
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-navy/70">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 font-semibold text-gold-dark hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
};
