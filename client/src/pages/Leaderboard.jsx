import { useCallback, useEffect, useState } from 'react';
import { Trophy, Info } from 'lucide-react';
import { api } from '../services/api.js';

export default function Leaderboard() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLeaderboard = useCallback(() => {
    setLoading(true);
    setError('');
    api
      .getLeaderboard()
      .then((data) => {
        setEntries(data.leaderboard || []);
      })
      .catch((err) => {
        setError(err.message || 'Could not load leaderboard.');
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  return (
    <div className="mx-auto max-w-4xl py-4 sm:py-8 space-y-4">
      <div className="rounded-3xl border border-[#D4AF37] bg-[#0F2922] p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[#F59E0B] text-[#0B1120]">
              <Trophy className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-[#F8FAFC]">Leaderboard</h1>
              <p className="text-sm text-[#94A3B8]">Top players by wins, Mendicots &amp; score</p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadLeaderboard}
            disabled={loading}
            className="min-h-[36px] rounded-lg border border-[#D4AF37]/40 bg-[#131C2E] px-3.5 py-1 text-xs font-bold text-[#F59E0B] hover:bg-[#F59E0B] hover:text-[#0B1120] disabled:opacity-50 cursor-pointer transition-colors"
          >
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#D4AF37]/30 bg-[#0C1F1A] p-3 text-xs sm:text-sm text-[#94A3B8]">
          <Info className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            <strong className="text-[#F8FAFC]">Casual play only:</strong> Although the server replays every Solo move to verify legality and scoring, the initial deal comes from the client and could theoretically be crafted.
          </span>
        </div>

        {loading && (
          <p className="mt-6 text-center text-sm text-[#94A3B8]">Loading leaderboard...</p>
        )}

        {error && (
          <div
            role="alert"
            className="mt-6 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-rose-950/70 border border-[#F43F5E]/60 p-3 text-sm text-rose-100"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={loadLeaderboard}
              className="rounded-lg bg-[#F59E0B] px-3 py-1 text-xs font-bold text-[#0B1120] hover:brightness-110 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && entries.length === 0 && (
          <p className="mt-6 text-center text-sm text-[#94A3B8]">
            No ranked matches recorded yet. Be the first to win!
          </p>
        )}

        {!loading && !error && entries.length > 0 && (
          <div className="mt-6 overflow-x-auto rounded-2xl border border-[#D4AF37]/25 bg-[#131C2E]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#1E293B] text-xs uppercase tracking-wider text-[#F59E0B] bg-[#0B141A]">
                <tr>
                  <th className="px-3 py-3">#</th>
                  <th className="px-3 py-3">Player</th>
                  <th className="px-3 py-3 text-right">Wins</th>
                  <th className="px-3 py-3 text-right">Played</th>
                  <th className="px-3 py-3 text-right">Mendicots</th>
                  <th className="px-3 py-3 text-right">Tens</th>
                  <th className="px-3 py-3 text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E293B]">
                {entries.map((row, index) => (
                  <tr key={row.id || row.username} className="hover:bg-white/[0.03] transition-colors">
                    <td className="px-3 py-3 font-extrabold text-[#F59E0B]">{index + 1}</td>
                    <td className="px-3 py-3 font-semibold text-[#F8FAFC]">{row.username}</td>
                    <td className="px-3 py-3 text-right font-bold text-[#22D3EE]">
                      {row.stats?.wins ?? 0}
                    </td>
                    <td className="px-3 py-3 text-right text-[#94A3B8]">{row.stats?.played ?? 0}</td>
                    <td className="px-3 py-3 text-right font-bold text-[#F59E0B]">
                      {row.stats?.mendicots ?? 0}
                    </td>
                    <td className="px-3 py-3 text-right text-[#94A3B8]">
                      {row.stats?.tensCaptured ?? 0}
                    </td>
                    <td className="px-3 py-3 text-right font-bold text-emerald-400">
                      {row.stats?.score ?? 0}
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
}
