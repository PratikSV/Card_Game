import { memo } from 'react';
import { EyeOff, Shield, Sparkles } from 'lucide-react';
import { SEAT_LABELS, TEAMS } from '../game/constants.js';

const PassScreen = memo(function PassScreen({ seat, playerName, onReady }) {
  const team = TEAMS[seat];
  const isTeamA = team === 'A';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Pass device to ${playerName}`}
      className="rounded-3xl border-4 border-[#FFC531] bg-[#0F766E] p-6 sm:p-10 text-center shadow-2xl max-w-md mx-auto my-6"
    >
      <div className="mx-auto mb-4 w-14 h-14 rounded-full bg-[#111827]/40 flex items-center justify-center border-2 border-[#FFC531]">
        <EyeOff className="w-7 h-7 text-[#FFC531]" aria-hidden="true" />
      </div>

      <p className="text-xs font-bold uppercase tracking-widest text-[#FFC531]">
        Pass-and-Play Privacy
      </p>
      <h2 className="mt-2 text-2xl sm:text-3xl font-black text-[#FFF8E7]">
        Pass to {playerName}
      </h2>

      <div
        className={`mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold border-2 bg-[#111827]/60 ${
          isTeamA
            ? 'border-[#22D3EE] text-[#22D3EE]'
            : 'border-[#FF4D8D] text-[#FF4D8D]'
        }`}
      >
        {isTeamA ? (
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
        ) : (
          <Shield className="w-3.5 h-3.5" aria-hidden="true" />
        )}
        <span>
          {SEAT_LABELS[seat]} • Team {team} ({isTeamA ? 'N/S' : 'E/W'})
        </span>
      </div>

      <p className="mt-4 text-sm text-[#FFF8E7]/90">
        All cards are hidden so nobody peeks. Hand the device over, then tap Ready to see your hand.
      </p>

      <button
        type="button"
        onClick={onReady}
        className="mt-6 w-full min-h-[48px] rounded-xl bg-[#FF9F1C] px-6 py-3 text-base font-extrabold text-[#111827] shadow-lg hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FFC531] cursor-pointer"
      >
        I&apos;m Ready — Show My Cards
      </button>
    </div>
  );
});

export default PassScreen;
