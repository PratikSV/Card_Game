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
      <div className="rounded-3xl border-4 border-[#FFC531] bg-[#0F766E] p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center gap-2.5 mb-2">
          <div className="p-2 rounded-xl bg-[#FFC531] text-[#111827]">
            <UserPlus className="w-5 h-5" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-black text-[#FFF8E7]">Create Account</h1>
        </div>
        <p className="text-sm text-[#FFF8E7]/85">Track your Solo wins, Mendicots, and history.</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <div role="alert" className="rounded-xl bg-rose-950/80 border border-rose-400 px-3 py-2 text-sm text-rose-100">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="reg-username" className="block text-sm font-bold mb-1">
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
              className="w-full min-h-[44px] rounded-xl bg-[#FFF8E7] px-3.5 py-2 text-[#111827] font-medium focus:outline-none focus:ring-3 focus:ring-[#FFC531]"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-sm font-bold mb-1">
              Email
            </label>
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full min-h-[44px] rounded-xl bg-[#FFF8E7] px-3.5 py-2 text-[#111827] font-medium focus:outline-none focus:ring-3 focus:ring-[#FFC531]"
            />
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-sm font-bold mb-1">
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
              className="w-full min-h-[44px] rounded-xl bg-[#FFF8E7] px-3.5 py-2 text-[#111827] font-medium focus:outline-none focus:ring-3 focus:ring-[#FFC531]"
            />
            <p className="mt-1 text-xs text-[#FFF8E7]/75">At least 8 characters.</p>
          </div>

          <label className="flex items-start gap-2.5 rounded-xl bg-[#111827]/40 p-3 border border-white/15 cursor-pointer">
            <input
              type="checkbox"
              checked={termsAccepted}
              onChange={(e) => setTermsAccepted(e.target.checked)}
              required
              className="mt-0.5 w-4 h-4 accent-[#FF9F1C]"
            />
            <span className="text-xs sm:text-sm text-[#FFF8E7]/95">
              I have read and agree to the{' '}
              <Link to="/terms" className="font-bold text-[#FFC531] underline">
                Terms and Conditions
              </Link>{' '}
              (v{TERMS_VERSION}).
            </span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[48px] rounded-xl bg-[#FF9F1C] px-5 py-2.5 text-base font-black text-[#111827] shadow-lg hover:brightness-110 disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Creating account...' : 'Sign up'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-[#FFF8E7]/85">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-[#FFC531] underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
