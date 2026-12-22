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
      <div className="rounded-xl border-2 border-[#22D3EE] bg-[#111827]/60 px-2.5 py-2 sm:px-3">
        <div className="flex items-center gap-1.5 text-[#22D3EE] font-extrabold text-xs sm:text-sm">
          <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">Team A</span>
          <span className="hidden sm:inline font-medium text-[#FFF8E7]/75">(N/S)</span>
        </div>
        <div className="mt-1 flex items-baseline justify-between gap-2 text-xs sm:text-sm">
          <span>
            Tens: <strong className="text-[#FFC531] text-base">{scores.tensA}</strong>
          </span>
          <span className="text-[#FFF8E7]/85">
            Tricks: <strong>{scores.tricksA}</strong>
          </span>
        </div>
      </div>

      {/* Center Status: Trick & Trump */}
      <div className="rounded-xl border-2 border-[#FFC531]/80 bg-[#111827]/60 px-2 py-2 text-center flex flex-col items-center justify-center">
        <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-[#FFC531]">
          Trick {Math.min(trickNumber, 13)}/13
        </span>
        <div className="mt-0.5 flex items-center gap-1 text-xs sm:text-sm font-bold">
          {trumpSuit ? (
            <>
              <span className="text-[#FFF8E7]/80">Hukum:</span>
              <span
                className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#FFF8E7] font-extrabold ${
                  trumpRed ? 'text-[#D7263D]' : 'text-[#111827]'
                }`}
              >
                <span aria-hidden="true">{SUIT_SYMBOLS[trumpSuit]}</span>
                <span className="hidden sm:inline">{SUIT_LABELS[trumpSuit]}</span>
              </span>
            </>
          ) : (
            <span className="inline-flex items-center gap-1 text-[#FFF8E7]/80">
              <Crown className="w-3.5 h-3.5 text-[#FFC531]" aria-hidden="true" />
              No Trump
            </span>
          )}
        </div>
        <span className="sr-only">
          Mode: {mode === 'pass_and_play' ? 'Pass and Play' : 'Solo vs Bots'}
        </span>
      </div>

      {/* Team B */}
      <div className="rounded-xl border-2 border-[#FF4D8D] bg-[#111827]/60 px-2.5 py-2 sm:px-3">
        <div className="flex items-center gap-1.5 text-[#FF4D8D] font-extrabold text-xs sm:text-sm">
          <Shield className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">Team B</span>
          <span className="hidden sm:inline font-medium text-[#FFF8E7]/75">(E/W)</span>
        </div>
        <div className="mt-1 flex items-baseline justify-between gap-2 text-xs sm:text-sm">
          <span>
            Tens: <strong className="text-[#FFC531] text-base">{scores.tensB}</strong>
          </span>
          <span className="text-[#FFF8E7]/85">
            Tricks: <strong>{scores.tricksB}</strong>
          </span>
        </div>
      </div>
    </div>
  );
});

export default ScoreBoard;
