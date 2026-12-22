import { Link } from 'react-router-dom';
import { Play, BookOpen, Trophy, Users, Bot, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Home() {
  const { user } = useAuth();

  return (
    <div className="mx-auto max-w-5xl py-6 sm:py-12 space-y-10">
      {/* Hero */}
      <section className="rounded-3xl border-4 border-[#FFC531] bg-[#0F766E] p-6 sm:p-12 shadow-2xl text-center relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,197,49,0.2)_0%,transparent_60%)]"
        />
        <div className="relative z-10 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#111827]/60 border border-[#FFC531]/70 px-4 py-1 text-xs font-extrabold uppercase tracking-widest text-[#FFC531]">
            <span>♠ ♥ ♦ ♣</span>
            <span>4-Player Partnership Card Game</span>
          </div>

          <h1 className="mt-4 text-4xl sm:text-6xl font-black tracking-tight text-[#FFF8E7]">
            Mendicot <span className="text-[#FFC531]">(Coat)</span>
          </h1>

          <p className="mt-4 text-base sm:text-lg text-[#FFF8E7]/90">
            Team up, capture the four Tens (Mendis), set the Hukum (trump), and sweep all 4 Tens for a celebratory <strong>Mendicot</strong>!
          </p>

          <div className="mt-7 flex flex-col sm:flex-row justify-center gap-3">
            <Link
              to="/play"
              className="min-h-[52px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF9F1C] px-7 py-3 text-base sm:text-lg font-black text-[#111827] shadow-lg hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FFC531]"
            >
              <Play className="w-5 h-5 fill-current" aria-hidden="true" />
              Play Now
            </Link>
            <Link
              to="/how-to-play"
              className="min-h-[52px] inline-flex items-center justify-center gap-2 rounded-xl border-2 border-[#FFC531] bg-[#111827]/45 px-7 py-3 text-base font-extrabold text-[#FFF8E7] hover:bg-[#111827]/70 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FFC531]"
            >
              <BookOpen className="w-5 h-5" aria-hidden="true" />
              How to Play
            </Link>
          </div>

          {!user && (
            <p className="mt-4 text-xs sm:text-sm text-[#FFF8E7]/85">
              Play instantly as a guest — or{' '}
              <Link to="/register" className="font-bold text-[#FFC531] underline hover:no-underline">
                create a free account
              </Link>{' '}
              to track your Solo wins.
            </p>
          )}
        </div>
      </section>

      {/* Highlights */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl border-2 border-[#22D3EE]/60 bg-[#111827]/55 p-5">
          <div className="inline-flex p-2.5 rounded-xl bg-[#22D3EE]/15 text-[#22D3EE]">
            <Bot className="w-6 h-6" aria-hidden="true" />
          </div>
          <h2 className="mt-3 text-lg font-extrabold text-[#FFF8E7]">Solo vs 3 Smart Bots</h2>
          <p className="mt-1.5 text-sm text-[#FFF8E7]/80">
            Play South with a helpful North Bot partner. Bots follow suit, protect Tens, and set Hukum using only public info.
          </p>
        </div>

        <div className="rounded-2xl border-2 border-[#FF4D8D]/60 bg-[#111827]/55 p-5">
          <div className="inline-flex p-2.5 rounded-xl bg-[#FF4D8D]/15 text-[#FF4D8D]">
            <Users className="w-6 h-6" aria-hidden="true" />
          </div>
          <h2 className="mt-3 text-lg font-extrabold text-[#FFF8E7]">Pass-and-Play (4P)</h2>
          <p className="mt-1.5 text-sm text-[#FFF8E7]/80">
            Gather 4 players on one phone or laptop. A privacy screen hides every hand until the next player taps Ready.
          </p>
        </div>

        <div className="rounded-2xl border-2 border-[#FFC531]/60 bg-[#111827]/55 p-5">
          <div className="inline-flex p-2.5 rounded-xl bg-[#FFC531]/15 text-[#FFC531]">
            <ShieldCheck className="w-6 h-6" aria-hidden="true" />
          </div>
          <h2 className="mt-3 text-lg font-extrabold text-[#FFF8E7]">Server-Verified Replays</h2>
          <p className="mt-1.5 text-sm text-[#FFF8E7]/80">
            Logged-in Solo matches are replayed move-by-move on the server before updating your stats and the casual leaderboard.
          </p>
        </div>
      </section>

      <section className="flex justify-center">
        <Link
          to="/leaderboard"
          className="inline-flex items-center gap-2 text-sm font-bold text-[#FFC531] hover:underline"
        >
          <Trophy className="w-4 h-4" aria-hidden="true" />
          View Casual Leaderboard
        </Link>
      </section>
    </div>
  );
}
