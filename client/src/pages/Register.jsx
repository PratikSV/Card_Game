import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { TERMS_VERSION } from './Terms.jsx';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!termsAccepted) {
      setError('You must accept the Terms and Conditions to create an account.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        username: username.trim(),
        email: email.trim(),
        password,
        termsAccepted: true,
        termsVersion: TERMS_VERSION,
      });
      navigate('/play');
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-6 sm:py-12">
      <div className="rounded-3xl border border-[#D4AF37] bg-[#0F2922] p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center gap-2.5 mb-2">
          <div className="p-2 rounded-xl bg-[#F59E0B] text-[#0B1120]">
            <UserPlus className="w-5 h-5" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-black text-[#F8FAFC]">Create Account</h1>
        </div>
        <p className="text-sm text-[#94A3B8]">
          Track your Solo wins, Mendicots, and match history.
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
            <label htmlFor="reg-username" className="block text-sm font-semibold text-[#F8FAFC] mb-1.5">
              Username
            </label>
            <input
              id="reg-username"
              type="text"
              autoComplete="username"
              minLength={3}
              maxLength={24}
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#1E293B] bg-[#0B141A] px-3.5 py-2 text-[#F8FAFC] font-medium focus:outline-none focus:ring-2 focus:ring-[#F59E0B] focus:border-[#F59E0B]"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-sm font-semibold text-[#F8FAFC] mb-1.5">
              Email
            </label>
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#1E293B] bg-[#0B141A] px-3.5 py-2 text-[#F8FAFC] font-medium focus:outline-none focus:ring-2 focus:ring-[#F59E0B] focus:border-[#F59E0B]"
            />
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-sm font-semibold text-[#F8FAFC] mb-1.5">
              Password
            </label>
            <input
              id="reg-password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#1E293B] bg-[#0B141A] px-3.5 py-2 text-[#F8FAFC] font-medium focus:outline-none focus:ring-2 focus:ring-[#F59E0B] focus:border-[#F59E0B]"
            />
            <p className="mt-1 text-xs text-[#94A3B8]">At least 8 characters.</p>
          </div>

          <label className="flex items-start gap-2.5 rounded-xl bg-[#0C1F1A] p-3 border border-[#1E293B] cursor-pointer">
            <input
              type="checkbox"
              checked={termsAccepted}
              onChange={(e) => setTermsAccepted(e.target.checked)}
              required
              className="mt-0.5 w-4 h-4 accent-[#F59E0B]"
            />
            <span className="text-xs sm:text-sm text-[#F8FAFC]">
              I have read and agree to the{' '}
              <Link to="/terms" className="font-semibold text-[#F59E0B] hover:underline">
                Terms and Conditions
              </Link>{' '}
              (v{TERMS_VERSION}).
            </span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[48px] rounded-xl bg-[#F59E0B] px-5 py-2.5 text-base font-extrabold text-[#0B1120] shadow-lg hover:brightness-110 disabled:opacity-60 cursor-pointer transition-all"
          >
            {submitting ? 'Creating account...' : 'Sign up'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-[#94A3B8]">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#F59E0B] hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
