import { memo } from 'react';
import { Crown, Shield, Sparkles } from 'lucide-react';
import { SUIT_LABELS, SUIT_SYMBOLS, isRedSuit } from '../game/constants.js';

const ScoreBoard = memo(function ScoreBoard({
  scores,
  trumpSuit,
  trickNumber,
  mode,
}) {
  const trumpRed = trumpSuit ? isRedSuit(trumpSuit) : false;

  return (
    <div className="grid grid-cols-3 gap-2 sm:gap-3 w-full">
      {/* Team A */}
      <div className="rounded-xl border border-[#22D3EE]/60 bg-[#131C2E] px-2.5 py-2 sm:px-3.5 shadow-md">
        <div className="flex items-center gap-1.5 text-[#22D3EE] font-bold text-xs sm:text-sm">
          <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">Team A</span>
          <span className="hidden sm:inline font-medium text-[#94A3B8]">(N/S)</span>
        </div>
        <div className="mt-1 flex items-baseline justify-between gap-2 text-xs sm:text-sm text-[#F8FAFC]">
          <span>
            Tens: <strong className="text-[#F59E0B] text-base">{scores.tensA}</strong>
          </span>
          <span className="text-[#94A3B8]">
            Tricks: <strong className="text-[#F8FAFC]">{scores.tricksA}</strong>
          </span>
        </div>
      </div>

      {/* Center Status: Trick & Trump */}
      <div className="rounded-xl border border-[#D4AF37]/60 bg-[#131C2E] px-2 py-2 text-center flex flex-col items-center justify-center shadow-md">
        <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-[#F59E0B]">
          Trick {Math.min(trickNumber, 13)}/13
        </span>
        <div className="mt-0.5 flex items-center gap-1 text-xs sm:text-sm font-bold">
          {trumpSuit ? (
            <>
              <span className="text-[#94A3B8]">Hukum:</span>
              <span
                className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-white font-extrabold ${
                  trumpRed ? 'text-[#DC2626]' : 'text-[#0F172A]'
                }`}
              >
                <span aria-hidden="true">{SUIT_SYMBOLS[trumpSuit]}</span>
                <span className="hidden sm:inline">{SUIT_LABELS[trumpSuit]}</span>
              </span>
            </>
          ) : (
            <span className="inline-flex items-center gap-1 text-[#94A3B8]">
              <Crown className="w-3.5 h-3.5 text-[#F59E0B]" aria-hidden="true" />
              No Trump
            </span>
          )}
        </div>
        <span className="sr-only">
          Mode: {mode === 'pass_and_play' ? 'Pass and Play' : 'Solo vs Bots'}
        </span>
      </div>

      {/* Team B */}
      <div className="rounded-xl border border-[#F43F5E]/60 bg-[#131C2E] px-2.5 py-2 sm:px-3.5 shadow-md">
        <div className="flex items-center gap-1.5 text-[#F43F5E] font-bold text-xs sm:text-sm">
          <Shield className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">Team B</span>
          <span className="hidden sm:inline font-medium text-[#94A3B8]">(E/W)</span>
        </div>
        <div className="mt-1 flex items-baseline justify-between gap-2 text-xs sm:text-sm text-[#F8FAFC]">
          <span>
            Tens: <strong className="text-[#F59E0B] text-base">{scores.tensB}</strong>
          </span>
          <span className="text-[#94A3B8]">
            Tricks: <strong className="text-[#F8FAFC]">{scores.tricksB}</strong>
          </span>
        </div>
      </div>
    </div>
  );
});

export default ScoreBoard;
