import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, Lock, AlertCircle, ShieldAlert } from 'lucide-react';
import api from '../../../api/axios';
import { useAuth, ROLE_HOME_ROUTES } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';

export default function ChangePasswordPage() {
  const { role, mustChangePassword, markPasswordChanged, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (newPassword.length < 8 || newPassword.length > 72) {
      setError('New password must be between 8 and 72 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setLoading(true);
    try {
      const refreshToken = localStorage.getItem('refresh_token');

      await api.post('/auth/change-password', {
        current_password: currentPassword,
        new_password: newPassword,
        ...(refreshToken && refreshToken !== 'mock-refresh-token'
          ? { current_refresh_token: refreshToken }
          : {}),
      });

      markPasswordChanged();
      toast?.success?.('Password updated successfully.');
      navigate(ROLE_HOME_ROUTES[role] || '/', { replace: true });
    } catch (err) {
      const detail = err.response?.data?.detail || err.response?.data?.title;
      setError(
        typeof detail === 'string'
          ? detail
          : 'Failed to change password. Check your current password.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
   <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-teal-100 via-slate-200 to-teal-100/80 px-4">
      <div className="w-full max-w-md rounded-2xl border border-teal-100/80 bg-white/95 p-8 shadow-lg shadow-teal-950/5 backdrop-blur-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-teal-600 text-white">
            <KeyRound className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Change Password</h1>
          <p className="mt-1 text-sm text-slate-500">
            Choose a strong new password for your account
          </p>
        </div>

        {mustChangePassword && (
          <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-800">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <span>
              <strong>First-time login:</strong> You must replace the default
              password before accessing NephroCare.
            </span>
          </div>
        )}

        {error && (
          <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Current Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-3.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              New Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                minLength={8}
                maxLength={72}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-3.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Confirm New Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                minLength={8}
                maxLength={72}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-3.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-teal-600 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-60"
          >
            {loading ? 'Updating...' : 'Update Password'}
          </button>

          {!mustChangePassword ? (
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="w-full rounded-lg border border-slate-300 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
          ) : (
            <button
              type="button"
              onClick={logout}
              className="w-full text-center text-xs font-medium text-slate-500 hover:text-slate-700"
            >
              Sign out instead
            </button>
          )}
        </form>
      </div>
    </div>
  );
}