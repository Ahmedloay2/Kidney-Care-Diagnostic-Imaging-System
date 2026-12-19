import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, Phone, Lock, AlertCircle } from 'lucide-react';
import { useAuth, ROLE_HOME_ROUTES } from '../../../context/AuthContext';

const DEMO_ROLES = ['admin', 'doctor', 'nurse', 'receptionist', 'patient'];

export default function LoginPage() {
  const { login, loginAsDemoRole } = useAuth();
  const navigate = useNavigate();

  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const userData = await login(phone.trim(), password);
      if (userData?.must_change_password) {
        navigate('/change-password', { replace: true });
      } else {
        const userRole = userData?.role?.toLowerCase();
        navigate(ROLE_HOME_ROUTES[userRole] || '/', { replace: true });
      }
    } catch (err) {
      if (!err.response) {
        setError(
          'Backend server is offline (localhost:8000). Use Dev Quick Login below to preview roles.'
        );
      } else {
        const detail = err.response?.data?.detail;
        setError(
          typeof detail === 'string'
            ? detail
            : 'Invalid phone number or password, or account is inactive.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = (selectedRole) => {
    loginAsDemoRole(selectedRole);
    navigate(ROLE_HOME_ROUTES[selectedRole] || '/', { replace: true });
  };

  return (
<div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-teal-100 via-slate-200 to-teal-100/80 px-4">
      <div className="w-full max-w-md rounded-2xl border border-teal-100/80 bg-white/95 p-8 shadow-lg shadow-teal-950/5 backdrop-blur-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm">
            <Activity className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">NephroCare</h1>
          <p className="mt-1 text-sm text-slate-500">
            Sign in with your registered phone number
          </p>
        </div>

        {error && (
          <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="phone"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Phone Number
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                id="phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 01012345678"
                className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-teal-600 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

   {import.meta.env.VITE_USE_MOCK === 'true' && (
          <div className="mt-6 border-t border-slate-200 pt-5">
            <p className="mb-2.5 text-center text-xs font-medium uppercase tracking-wider text-slate-400">
              Dev Quick Login (Preview Shell)
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {DEMO_ROLES.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => handleDemoLogin(r)}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium capitalize text-slate-700 transition hover:border-teal-600 hover:bg-teal-50 hover:text-teal-700"
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}