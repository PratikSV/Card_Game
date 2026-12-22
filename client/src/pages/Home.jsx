import { Link } from 'react-router-dom';
import { Play, BookOpen, Trophy, Users, Bot, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { playSound } from '../utils/soundManager.js';

export default function Home() {
  const { user } = useAuth();

  return (
    <div className="mx-auto max-w-5xl py-6 sm:py-12 space-y-10">
      {/* Hero */}
      <section className="rounded-3xl border border-[#D4AF37] bg-[#0F2922] p-6 sm:p-12 shadow-2xl text-center relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(245,158,11,0.14)_0%,transparent_60%)]"
        />
        <div className="relative z-10 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#0C1F1A] border border-[#D4AF37]/50 px-4 py-1 text-xs font-bold uppercase tracking-widest text-[#F59E0B]">
            <span>♠ ♥ ♦ ♣</span>
            <span>4-Player Partnership Card Game</span>
          </div>

          <h1 className="mt-4 text-4xl sm:text-6xl font-black tracking-tight text-[#F8FAFC]">
            Mendicot <span className="text-[#F59E0B]">(Coat)</span>
          </h1>

          <p className="mt-4 text-base sm:text-lg text-[#94A3B8]">
            Team up, capture the four Tens (Mendis), set the Hukum (trump), and sweep all 4 Tens for a celebratory <strong className="text-[#F8FAFC]">Mendicot</strong>!
          </p>

          <div className="mt-7 flex flex-col sm:flex-row justify-center gap-3">
            <Link
              to="/play"
              onClick={() => playSound('uiClick')}
              className="min-h-[52px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#F59E0B] px-7 py-3 text-base sm:text-lg font-extrabold text-[#0B1120] shadow-lg hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F59E0B]/50 transition-all"
            >
              <Play className="w-5 h-5 fill-current" aria-hidden="true" />
              Play Now
            </Link>
            <Link
              to="/how-to-play"
              className="min-h-[52px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/70 bg-[#0C1F1A] px-7 py-3 text-base font-bold text-[#F8FAFC] hover:bg-[#131C2E] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F59E0B]/40 transition-colors"
            >
              <BookOpen className="w-5 h-5 text-[#F59E0B]" aria-hidden="true" />
              How to Play
            </Link>
          </div>

          {!user && (
            <p className="mt-4 text-xs sm:text-sm text-[#94A3B8]">
              Play instantly as a guest — or{' '}
              <Link to="/register" className="font-semibold text-[#F59E0B] hover:underline">
                create a free account
              </Link>{' '}
              to track your Solo wins &amp; unlock Play with Friends.
            </p>
          )}
        </div>
      </section>

      {/* Highlights */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-[#22D3EE]/35 bg-[#131C2E] p-5 shadow-lg">
          <div className="inline-flex p-2.5 rounded-xl bg-[#22D3EE]/10 text-[#22D3EE] border border-[#22D3EE]/25">
            <Bot className="w-6 h-6" aria-hidden="true" />
          </div>
          <h2 className="mt-3 text-lg font-bold text-[#F8FAFC]">Solo vs 3 Smart Bots</h2>
          <p className="mt-1.5 text-sm text-[#94A3B8]">
            Play South with a helpful North Bot partner. Bots follow suit, protect Tens, and set Hukum using only public info.
          </p>
        </div>

        <div className="rounded-2xl border border-[#F43F5E]/35 bg-[#131C2E] p-5 shadow-lg">
          <div className="inline-flex p-2.5 rounded-xl bg-[#F43F5E]/10 text-[#F43F5E] border border-[#F43F5E]/25">
            <Users className="w-6 h-6" aria-hidden="true" />
          </div>
          <h2 className="mt-3 text-lg font-bold text-[#F8FAFC]">Pass-and-Play (4P)</h2>
          <p className="mt-1.5 text-sm text-[#94A3B8]">
            Gather 4 players on one phone or laptop. A privacy screen hides every hand until the next player taps Ready.
          </p>
        </div>

        <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#131C2E] p-5 shadow-lg">
          <div className="inline-flex p-2.5 rounded-xl bg-[#F59E0B]/10 text-[#F59E0B] border border-[#D4AF37]/25">
            <ShieldCheck className="w-6 h-6" aria-hidden="true" />
          </div>
          <h2 className="mt-3 text-lg font-bold text-[#F8FAFC]">Server-Verified Replays</h2>
          <p className="mt-1.5 text-sm text-[#94A3B8]">
            Logged-in Solo matches are replayed move-by-move on the server before updating your stats and the casual leaderboard.
          </p>
        </div>
      </section>

      <section className="flex justify-center">
        <Link
          to="/leaderboard"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#F59E0B] hover:underline"
        >
          <Trophy className="w-4 h-4" aria-hidden="true" />
          View Casual Leaderboard
        </Link>
      </section>
    </div>
  );
}
