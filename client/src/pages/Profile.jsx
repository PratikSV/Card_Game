import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, User, Trophy, History } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';

export default function Profile() {
  const { user, loading: authLoading, deleteAccount } = useAuth();
  const [matches, setMatches] = useState([]);
  const [loadingMatches, setLoadingMatches] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) return;
    let active = true;
    api
      .getMatches()
      .then((data) => {
        if (active) setMatches(data.matches || []);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load match history.');
      })
      .finally(() => {
        if (active) setLoadingMatches(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const handleDeleteAccount = async () => {
    setDeleting(true);
    setError('');
    try {
      await deleteAccount();
      navigate('/');
    } catch (err) {
      setError(err.message || 'Failed to delete account.');
      setDeleting(false);
    }
  };

  if (authLoading) {
    return <p className="py-10 text-center text-sm text-[#FFF8E7]/80">Loading profile...</p>;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md py-10 text-center rounded-3xl border-4 border-[#FFC531] bg-[#0F766E] p-8 shadow-2xl">
        <h1 className="text-2xl font-black">Sign in required</h1>
        <p className="mt-2 text-sm text-[#FFF8E7]/85">Log in to view your stats and match history.</p>
        <Link
          to="/login"
          className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#FF9F1C] px-6 py-2.5 font-extrabold text-[#111827]"
        >
          Go to Login
        </Link>
      </div>
    );
  }

  const stats = user.stats || { played: 0, wins: 0, losses: 0, mendicots: 0, tensCaptured: 0 };

  return (
    <div className="mx-auto max-w-4xl py-4 sm:py-8 space-y-6">
      {/* User header & stats */}
      <div className="rounded-3xl border-4 border-[#FFC531] bg-[#0F766E] p-6 sm:p-8 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-[#FFC531] text-[#111827]">
              <User className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black">{user.username}</h1>
              <p className="text-sm text-[#FFF8E7]/80">{user.email}</p>
            </div>
          </div>
          {user.termsAcceptedVersion && (
            <span className="rounded-full bg-[#111827]/60 border border-white/20 px-3 py-1 text-xs font-semibold text-[#FFF8E7]/85">
              Terms v{user.termsAcceptedVersion} accepted
            </span>
          )}
        </div>

        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Played', value: stats.played, color: 'text-[#FFF8E7]' },
            { label: 'Wins', value: stats.wins, color: 'text-[#22D3EE]' },
            { label: 'Mendicots', value: stats.mendicots, color: 'text-[#FFC531]' },
            { label: 'Tens Won', value: stats.tensCaptured, color: 'text-[#FF4D8D]' },
          ].map((stat) => (
            <div key={stat.label} className="rounded-2xl bg-[#111827]/60 border border-white/15 p-4 text-center">
              <div className={`text-2xl sm:text-3xl font-black ${stat.color}`}>{stat.value}</div>
              <div className="mt-1 text-xs font-bold uppercase tracking-wider text-[#FFF8E7]/75">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Match History */}
      <div className="rounded-3xl border-2 border-[#FFC531]/60 bg-[#111827]/55 p-6 shadow-xl">
        <div className="flex items-center gap-2 mb-4">
          <History className="w-5 h-5 text-[#FFC531]" aria-hidden="true" />
          <h2 className="text-xl font-extrabold">Recent Solo Matches</h2>
        </div>

        {loadingMatches && <p className="text-sm text-[#FFF8E7]/80">Loading matches...</p>}
        {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}

        {!loadingMatches && matches.length === 0 && (
          <p className="text-sm text-[#FFF8E7]/80">No saved Solo matches yet. Go play one!</p>
        )}

        {!loadingMatches && matches.length > 0 && (
          <ul className="space-y-2">
            {matches.map((m) => (
              <li
                key={m._id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/15 bg-[#111827]/60 px-4 py-3 text-sm"
              >
                <div className="flex items-center gap-2">
                  <Trophy
                    className={`w-4 h-4 ${m.winner === 'A' ? 'text-[#22D3EE]' : 'text-[#FF4D8D]'}`}
                    aria-hidden="true"
                  />
                  <span className="font-extrabold">
                    {m.winner === 'A' ? 'Victory' : 'Defeat'}
                    {m.isMendicot ? ' • Mendicot!' : ''}
                  </span>
                </div>
                <div className="text-xs sm:text-sm text-[#FFF8E7]/85">
                  Tens: <strong>{m.scores?.tensA}–{m.scores?.tensB}</strong> • Tricks:{' '}
                  <strong>{m.scores?.tricksA}–{m.scores?.tricksB}</strong>
                </div>
                <div className="text-xs text-[#FFF8E7]/65">
                  {new Date(m.createdAt).toLocaleDateString()}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Delete Account */}
      <div className="rounded-2xl border-2 border-rose-500/60 bg-rose-950/35 p-5">
        <h2 className="text-base font-extrabold text-rose-200">Delete Account &amp; Data</h2>
        <p className="mt-1 text-xs sm:text-sm text-rose-100/80">
          Permanently deletes your profile, stats, and all saved match history. This cannot be undone.
        </p>

        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="mt-4 min-h-[42px] inline-flex items-center gap-2 rounded-xl border border-rose-400 px-4 py-2 text-sm font-bold text-rose-100 hover:bg-rose-500/20 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            Delete My Account
          </button>
        ) : (
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleDeleteAccount}
              disabled={deleting}
              className="min-h-[42px] rounded-xl bg-rose-600 px-4 py-2 text-sm font-extrabold text-white hover:bg-rose-500 disabled:opacity-60 cursor-pointer"
            >
              {deleting ? 'Deleting...' : 'Yes, Permanently Delete'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="min-h-[42px] rounded-xl border border-white/30 px-4 py-2 text-sm font-bold text-[#FFF8E7] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
