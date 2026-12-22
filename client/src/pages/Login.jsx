import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate('/play');
    } catch (err) {
      setError(err.message || 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-6 sm:py-12">
      <div className="rounded-3xl border border-[#D4AF37] bg-[#0F2922] p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center gap-2.5 mb-2">
          <div className="p-2 rounded-xl bg-[#F59E0B] text-[#0B1120]">
            <LogIn className="w-5 h-5" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-black text-[#F8FAFC]">Log in</h1>
        </div>
        <p className="text-sm text-[#94A3B8]">
          Welcome back! Sign in to save your Solo stats &amp; play with friends.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-xl bg-rose-950/70 border border-[#F43F5E]/60 px-3 py-2 text-sm text-rose-100"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="login-email" className="block text-sm font-semibold text-[#F8FAFC] mb-1.5">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#1E293B] bg-[#0B141A] px-3.5 py-2 text-[#F8FAFC] placeholder-[#94A3B8]/50 font-medium focus:outline-none focus:ring-2 focus:ring-[#F59E0B] focus:border-[#F59E0B]"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm font-semibold text-[#F8FAFC] mb-1.5">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#1E293B] bg-[#0B141A] px-3.5 py-2 text-[#F8FAFC] placeholder-[#94A3B8]/50 font-medium focus:outline-none focus:ring-2 focus:ring-[#F59E0B] focus:border-[#F59E0B]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[48px] rounded-xl bg-[#F59E0B] px-5 py-2.5 text-base font-extrabold text-[#0B1120] shadow-lg hover:brightness-110 disabled:opacity-60 cursor-pointer transition-all"
          >
            {submitting ? 'Logging in...' : 'Log in'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-[#94A3B8]">
          New to Mendicot?{' '}
          <Link to="/register" className="font-semibold text-[#F59E0B] hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
