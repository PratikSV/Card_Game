import { Link } from 'react-router-dom';
import { BookOpen, Play, Sparkles, Shield } from 'lucide-react';

const RULES = [
  '4 players in 2 teams: North + South (Team A) vs East + West (Team B). Partners sit opposite each other.',
  'A standard 52-card deck is shuffled; each player gets 13 cards.',
  'Ranking, high to low: A, K, Q, J, 10, 9, 8, 7, 6, 5, 4, 3, 2.',
  'A random player leads the first trick. Play goes counter-clockwise: South → East → North → West.',
  'You must follow the led suit if you can. If you cannot follow suit, you may play any card.',
  'There is no trump at the start. The first time a player cannot follow suit and plays another suit, that suit becomes trump (Hukum) for the rest of the round, starting with that card.',
  'The highest trump wins the trick. With no trump in the trick, the highest card of the led suit wins. The winner leads the next trick.',
  'The goal is to capture Tens (Mendis). Capturing 3 or 4 Tens wins. At a 2–2 tie in Tens, the team with 7 or more tricks wins.',
  'Capturing all 4 Tens is a Mendicot (Coat). All 13 tricks are always played out, then the Mendicot is announced!',
];

export default function HowToPlay() {
  return (
    <div className="mx-auto max-w-3xl py-4 sm:py-8 space-y-6">
      <div className="rounded-3xl border-4 border-[#FFC531] bg-[#0F766E] p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#FFC531] text-[#111827]">
            <BookOpen className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-[#FFF8E7]">How to Play Mendicot</h1>
            <p className="text-sm text-[#FFF8E7]/85">Classic 4-player partnership rules</p>
          </div>
        </div>

        <ol className="mt-6 space-y-3 list-decimal list-inside text-sm sm:text-base text-[#FFF8E7]/95 leading-relaxed">
          {RULES.map((rule, i) => (
            <li key={i} className="rounded-xl bg-[#111827]/45 px-4 py-3 border border-white/10">
              {rule}
            </li>
          ))}
        </ol>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-xl border-2 border-[#22D3EE] bg-[#111827]/60 p-4">
            <div className="flex items-center gap-1.5 font-extrabold text-[#22D3EE]">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              Team A — Cyan
            </div>
            <p className="mt-1 text-xs sm:text-sm text-[#FFF8E7]/85">
              North &amp; South sit opposite each other and share captured Tens and tricks.
            </p>
          </div>
          <div className="rounded-xl border-2 border-[#FF4D8D] bg-[#111827]/60 p-4">
            <div className="flex items-center gap-1.5 font-extrabold text-[#FF4D8D]">
              <Shield className="w-4 h-4" aria-hidden="true" />
              Team B — Hot Pink
            </div>
            <p className="mt-1 text-xs sm:text-sm text-[#FFF8E7]/85">
              East &amp; West sit opposite each other and compete against Team A.
            </p>
          </div>
        </div>

        <div className="mt-6 flex justify-center">
          <Link
            to="/play"
            className="min-h-[48px] inline-flex items-center gap-2 rounded-xl bg-[#FF9F1C] px-7 py-3 text-base font-black text-[#111827] shadow-lg hover:brightness-110"
          >
            <Play className="w-5 h-5 fill-current" aria-hidden="true" />
            Jump into a Match
          </Link>
        </div>
      </div>
    </div>
  );
}
