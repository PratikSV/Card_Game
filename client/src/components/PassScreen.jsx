import { memo } from 'react';
import { EyeOff, Shield, Sparkles } from 'lucide-react';
import { SEAT_LABELS, getTeamForSeat } from '../game/constants.js';

const PassScreen = memo(function PassScreen({ seat, playerName, onReady, playerCount = 4 }) {
  const team = getTeamForSeat(seat, playerCount);
  const isTeamA = team === 'A';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Pass device to ${playerName}`}
      className="rounded-3xl border border-[#D4AF37] bg-[#0F2922] p-6 sm:p-10 text-center shadow-2xl max-w-md mx-auto my-6"
    >
      <div className="mx-auto mb-4 w-14 h-14 rounded-full bg-[#0C1F1A] flex items-center justify-center border border-[#D4AF37]">
        <EyeOff className="w-7 h-7 text-[#F59E0B]" aria-hidden="true" />
      </div>

      <p className="text-xs font-bold uppercase tracking-widest text-[#F59E0B]">
        Pass-and-Play Privacy
      </p>
      <h2 className="mt-2 text-2xl sm:text-3xl font-black text-[#F8FAFC]">
        Pass to {playerName}
      </h2>

      <div
        className={`mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold border bg-[#131C2E] ${
          isTeamA
            ? 'border-[#22D3EE]/60 text-[#22D3EE]'
            : 'border-[#F43F5E]/60 text-[#F43F5E]'
        }`}
      >
        {isTeamA ? (
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
        ) : (
          <Shield className="w-3.5 h-3.5" aria-hidden="true" />
        )}
        <span>
          {SEAT_LABELS[seat]} • Team {team} ({playerCount === 6 ? (isTeamA ? 'S/NE/NW' : 'SE/N/SW') : isTeamA ? 'N/S' : 'E/W'})
        </span>
      </div>

      <p className="mt-4 text-sm text-[#94A3B8]">
        All cards are hidden so nobody peeks. Hand the device over, then tap Ready to see your hand.
      </p>

      <button
        type="button"
        onClick={onReady}
        className="mt-6 w-full min-h-[48px] rounded-xl bg-[#F59E0B] px-6 py-3 text-base font-extrabold text-[#0B1120] shadow-lg hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F59E0B]/50 cursor-pointer transition-all"
      >
        I&apos;m Ready — Show My Cards
      </button>
    </div>
  );
});

export default PassScreen;
