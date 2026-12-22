import { memo } from 'react';
import { PartyPopper, Trophy } from 'lucide-react';

const COLORS = ['#FFC531', '#22D3EE', '#FF4D8D', '#FF9F1C', '#FFF8E7'];

const PIECES = Array.from({ length: 24 }, (_, idx) => ({
  id: idx,
  left: `${(idx * 4.3 + 2) % 98}%`,
  color: COLORS[idx % COLORS.length],
  delay: `${(idx % 6) * 0.12}s`,
  duration: `${2 + (idx % 4) * 0.35}s`,
}));

const Celebration = memo(function Celebration({ isMendicot, winnerLabel }) {
  if (!isMendicot) return null;

  return (
    <>
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-50">
        {PIECES.map((piece) => (
          <span
            key={piece.id}
            className="confetti-piece"
            style={{
              left: piece.left,
              backgroundColor: piece.color,
              '--fall-delay': piece.delay,
              '--fall-duration': piece.duration,
            }}
          />
        ))}
      </div>
      <div
        role="status"
        aria-live="polite"
        className="mb-3 inline-flex items-center gap-2 rounded-full bg-[#FFC531] px-4 py-1.5 text-sm font-black text-[#111827] shadow-lg"
      >
        <PartyPopper className="w-4 h-4" aria-hidden="true" />
        <span>MENDICOT (COAT)! {winnerLabel} captured all 4 Tens!</span>
        <Trophy className="w-4 h-4" aria-hidden="true" />
      </div>
    </>
  );
});

export default Celebration;
