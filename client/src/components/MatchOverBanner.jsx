import { Shirt, ShieldOff, Trophy } from 'lucide-react';
import Celebration from './Celebration.jsx';
import {
  COAT_LOSER_HEADLINE,
  COAT_LOSER_PUNCHLINE,
  NORMAL_LOSS_NOTE,
} from '../utils/matchOutcome.js';

export default function MatchOverBanner({
  isLoserView,
  isCoat,
  winnersText,
  winnerTens,
  loserTens,
  winnerTricks,
  coldPenalty = 0,
  winnerHeading = 'YOU WIN!',
}) {
  if (!isLoserView) {
    return (
      <>
        <Celebration isMendicot={isCoat} winnerLabel={winnersText} />
        <div className="mx-auto mb-3 w-16 h-16 rounded-full bg-[#F59E0B] flex items-center justify-center text-[#0B1120] shadow-lg">
          <Trophy className="w-9 h-9" aria-hidden="true" />
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#F59E0B]/15 border border-[#D99B26]/50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#F59E0B]">
          {isCoat ? '🎉 MENDICOT (COAT)!' : '🏆 VICTORY!'}
        </div>
        <h2 className="mt-2 text-3xl sm:text-4xl font-black text-[#F8FAFC]">
          {winnerHeading}
        </h2>
        <p className="mt-2 text-sm sm:text-base text-[#94A3B8]">
          Winners: <strong className="text-[#F8FAFC]">{winnersText}</strong> — Captured{' '}
          <strong className="text-[#F59E0B]">{winnerTens} Tens</strong>,{' '}
          <strong className="text-[#F8FAFC]">{winnerTricks} Tricks</strong>
        </p>
      </>
    );
  }

  if (isCoat) {
    const coatNote = coldPenalty === 0
      ? `${loserTens} Tens captured — full Coat sweep, no cold penalty applied.`
      : `${loserTens} Tens captured — full Coat sweep, cold penalty applied: ${coldPenalty}.`;

    return (
      <>
        <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#F43F5E] bg-gradient-to-b from-[#7F1D1D] to-[#450A0A] text-[#FCA5A5] ring-4 ring-[#F59E0B]/30 shadow-[0_0_24px_rgba(244,63,94,0.35)]">
          <Shirt className="h-8 w-8" aria-hidden="true" />
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#F43F5E]/60 bg-[rgba(153,27,27,0.55)] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#FCA5A5]">
          MATCH OVER
        </div>
        <h2 className="mt-2 text-3xl sm:text-4xl font-black text-[#FFF1F2]">
          YOU LOSE
        </h2>
        <p className="mt-2 text-2xl sm:text-3xl font-black text-[#FFE4E6]">
          {COAT_LOSER_HEADLINE}
        </p>
        <p className="mt-1 text-base sm:text-lg font-bold text-[#FDA4AF]">
          {COAT_LOSER_PUNCHLINE}
        </p>
        <p className="mt-3 text-sm sm:text-base text-[#FECDD3]">
          Winners: <strong className="text-white">{winnersText}</strong> won this match
          (captured <strong className="text-[#FBBF24]">{winnerTens} Tens</strong>,{' '}
          <strong className="text-white">{winnerTricks} Tricks</strong>).
        </p>
        <p className="mt-1.5 text-xs font-semibold text-[#FCA5A5]">
          {coatNote}
        </p>
      </>
    );
  }

  return (
    <>
      <div className="mx-auto mb-3 w-16 h-16 rounded-full bg-[#EF4444]/20 border border-[#EF4444]/50 flex items-center justify-center text-[#F43F5E] shadow-lg">
        <ShieldOff className="w-9 h-9" aria-hidden="true" />
      </div>
      <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EF4444]/15 border border-[#EF4444]/40 px-3 py-1 text-xs font-bold uppercase tracking-wider text-rose-300">
        MATCH OVER
      </div>
      <h2 className="mt-2 text-3xl sm:text-4xl font-black text-[#F8FAFC]">
        YOU LOSE
      </h2>
      <p className="mt-2 text-sm sm:text-base text-[#94A3B8]">
        Winners: <strong className="text-[#F8FAFC]">{winnersText}</strong> won this match
        (captured <strong className="text-[#F59E0B]">{winnerTens} Tens</strong>,{' '}
        <strong className="text-[#F8FAFC]">{winnerTricks} Tricks</strong>).
      </p>
      <p className="mt-1.5 text-xs font-semibold text-emerald-300/90">
        {NORMAL_LOSS_NOTE}
      </p>
    </>
  );
}
