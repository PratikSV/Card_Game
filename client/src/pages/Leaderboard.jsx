import { useEffect, useState } from 'react';
import { Trophy, Info } from 'lucide-react';
import { api } from '../services/api.js';

export default function Leaderboard() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .getLeaderboard()
      .then((data) => {
        if (active) setEntries(data.leaderboard || []);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load leaderboard.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mx-auto max-w-4xl py-4 sm:py-8 space-y-4">
      <div className="rounded-3xl border-4 border-[#FFC531] bg-[#0F766E] p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#FFC531] text-[#111827]">
            <Trophy className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-[#FFF8E7]">Leaderboard</h1>
            <p className="text-sm text-[#FFF8E7]/85">Top Solo players by wins &amp; Mendicots</p>
          </div>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#FFC531]/50 bg-[#111827]/55 p-3 text-xs sm:text-sm text-[#FFF8E7]/90">
          <Info className="w-4 h-4 text-[#FFC531] shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            <strong>Casual play only:</strong> Although the server replays every move to verify legality and scoring, the initial deal comes from the client and could theoretically be crafted.
          </span>
        </div>

        {loading && (
          <p className="mt-6 text-center text-sm text-[#FFF8E7]/80">Loading leaderboard...</p>
        )}

        {error && (
          <p role="alert" className="mt-6 rounded-xl bg-rose-950/70 border border-rose-400 p-3 text-sm text-rose-100">
            {error}
          </p>
        )}

        {!loading && !error && entries.length === 0 && (
          <p className="mt-6 text-center text-sm text-[#FFF8E7]/85">
            No ranked Solo matches recorded yet. Be the first to win!
          </p>
        )}

        {!loading && !error && entries.length > 0 && (
          <div className="mt-6 overflow-x-auto rounded-2xl border border-white/15 bg-[#111827]/60">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/15 text-xs uppercase tracking-wider text-[#FFC531]">
                <tr>
                  <th className="px-3 py-3">#</th>
                  <th className="px-3 py-3">Player</th>
                  <th className="px-3 py-3 text-right">Wins</th>
                  <th className="px-3 py-3 text-right">Played</th>
                  <th className="px-3 py-3 text-right">Mendicots</th>
                  <th className="px-3 py-3 text-right">Tens</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {entries.map((row, index) => (
                  <tr key={row.id || row.username} className="hover:bg-white/5">
                    <td className="px-3 py-3 font-extrabold text-[#FFC531]">{index + 1}</td>
                    <td className="px-3 py-3 font-bold text-[#FFF8E7]">{row.username}</td>
                    <td className="px-3 py-3 text-right font-extrabold text-[#22D3EE]">
                      {row.stats?.wins ?? 0}
                    </td>
                    <td className="px-3 py-3 text-right">{row.stats?.played ?? 0}</td>
                    <td className="px-3 py-3 text-right font-bold text-[#FFC531]">
                      {row.stats?.mendicots ?? 0}
                    </td>
                    <td className="px-3 py-3 text-right">{row.stats?.tensCaptured ?? 0}</td>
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
