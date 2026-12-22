import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, User, Trophy, History } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';

export default function Profile() {
  const { user, loading: authLoading, deleteAccount, refreshUser } = useAuth();
  const [matches, setMatches] = useState([]);
  const [loadingMatches, setLoadingMatches] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const loadMatches = () => {
    setLoadingMatches(true);
    setError('');
    refreshUser();
    api
      .getMatches()
      .then((data) => {
        setMatches(data.matches || []);
      })
      .catch((err) => {
        setError(err.message || 'Could not load match history.');
      })
      .finally(() => {
        setLoadingMatches(false);
      });
  };

  useEffect(() => {
    if (!user) return;
    loadMatches();
  }, [user?.id, refreshUser]);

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
    return <p className="py-10 text-center text-sm text-[#94A3B8]">Loading profile...</p>;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md py-10 text-center rounded-3xl border border-[#D4AF37] bg-[#0F2922] p-8 shadow-2xl">
        <h1 className="text-2xl font-black text-[#F8FAFC]">Sign in required</h1>
        <p className="mt-2 text-sm text-[#94A3B8]">Log in to view your stats and match history.</p>
        <Link
          to="/login"
          className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#F59E0B] px-6 py-2.5 font-bold text-[#0B1120] hover:brightness-110 transition-all"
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
      <div className="rounded-3xl border border-[#D4AF37] bg-[#0F2922] p-6 sm:p-8 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-[#F59E0B] text-[#0B1120]">
              <User className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-[#F8FAFC]">{user.username}</h1>
              <p className="text-sm text-[#94A3B8]">{user.email}</p>
            </div>
          </div>
          {user.termsAcceptedVersion && (
            <span className="rounded-full bg-[#0C1F1A] border border-[#D4AF37]/30 px-3 py-1 text-xs font-semibold text-[#94A3B8]">
              Terms v{user.termsAcceptedVersion} accepted
            </span>
          )}
        </div>

        <div className="mt-6 grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: 'Played', value: stats.played ?? 0, color: 'text-[#F8FAFC]' },
            { label: 'Wins', value: stats.wins ?? 0, color: 'text-[#22D3EE]' },
            { label: 'Mendicots', value: stats.mendicots ?? 0, color: 'text-[#F59E0B]' },
            { label: 'Tens Won', value: stats.tensCaptured ?? 0, color: 'text-[#F43F5E]' },
            { label: 'Score', value: stats.score ?? 0, color: 'text-emerald-400' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl bg-[#131C2E] border border-[#1E293B] p-4 text-center"
            >
              <div className={`text-2xl sm:text-3xl font-black ${stat.color}`}>{stat.value}</div>
              <div className="mt-1 text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Match History */}
      <div className="rounded-3xl border border-[#D4AF37]/35 bg-[#131C2E] p-6 shadow-xl">
        <div className="flex items-center gap-2 mb-4">
          <History className="w-5 h-5 text-[#F59E0B]" aria-hidden="true" />
          <h2 className="text-xl font-bold text-[#F8FAFC]">Recent Matches</h2>
        </div>

        {loadingMatches && <p className="text-sm text-[#94A3B8]">Loading matches...</p>}
        {error && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#F43F5E]/50 bg-rose-950/40 px-4 py-2.5 text-sm text-rose-200">
            <span>{error}</span>
            <button
              type="button"
              onClick={loadMatches}
              className="rounded-lg bg-[#F59E0B] px-3 py-1 text-xs font-bold text-[#0B1120] hover:brightness-110 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {!loadingMatches && matches.length === 0 && (
          <p className="text-sm text-[#94A3B8]">No saved matches yet. Go play one!</p>
        )}

        {!loadingMatches && matches.length > 0 && (
          <ul className="space-y-2">
            {matches.map((m) => {
              const won = typeof m.didWin === 'boolean' ? m.didWin : m.winner === 'A';
              const isMultiplayer = m.mode === 'multiplayer';
              return (
                <li
                  key={m._id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#1E293B] bg-[#0B141A] px-4 py-3 text-sm"
                >
                  <div className="flex items-center gap-2">
                    <Trophy
                      className={`w-4 h-4 ${won ? 'text-[#22D3EE]' : 'text-[#F43F5E]'}`}
                      aria-hidden="true"
                    />
                    <span className="font-bold text-[#F8FAFC]">
                      {won ? 'Victory' : 'Defeat'}
                      {m.isMendicot && won ? ' • Mendicot!' : ''}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${isMultiplayer
                          ? 'bg-[#F59E0B]/15 text-[#F59E0B] border border-[#F59E0B]/30'
                          : 'bg-[#22D3EE]/10 text-[#22D3EE] border border-[#22D3EE]/25'
                        }`}
                    >
                      {isMultiplayer ? `Friends${m.roomCode ? ` • ${m.roomCode}` : ''}` : 'Solo'}
                    </span>
                  </div>
                  <div className="text-xs sm:text-sm text-[#94A3B8]">
                    Tens: <strong className="text-[#F8FAFC]">{m.scores?.tensA}–{m.scores?.tensB}</strong> • Tricks:{' '}
                    <strong className="text-[#F8FAFC]">{m.scores?.tricksA}–{m.scores?.tricksB}</strong>
                  </div>
                  <div className="text-xs text-[#94A3B8]">
                    {new Date(m.completedAt || m.createdAt).toLocaleDateString()}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Delete Account */}
      <div className="rounded-2xl border border-[#F43F5E]/40 bg-rose-950/25 p-5">
        <h2 className="text-base font-bold text-rose-200">Delete Account &amp; Data</h2>
        <p className="mt-1 text-xs sm:text-sm text-rose-100/75">
          Permanently deletes your profile, stats, and all saved match history. This cannot be undone.
        </p>

        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="mt-4 min-h-[42px] inline-flex items-center gap-2 rounded-xl border border-[#F43F5E]/60 px-4 py-2 text-sm font-semibold text-rose-100 hover:bg-rose-500/20 cursor-pointer transition-colors"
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
              className="min-h-[42px] rounded-xl bg-[#F43F5E] px-4 py-2 text-sm font-bold text-white hover:brightness-110 disabled:opacity-60 cursor-pointer"
            >
              {deleting ? 'Deleting...' : 'Yes, Permanently Delete'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="min-h-[42px] rounded-xl border border-[#1E293B] bg-[#131C2E] px-4 py-2 text-sm font-semibold text-[#F8FAFC] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}