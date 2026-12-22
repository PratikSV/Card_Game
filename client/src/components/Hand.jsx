import { memo, useMemo } from 'react';
import Card from './Card.jsx';

const Hand = memo(function Hand({
  cards,
  legalCardIds,
  onPlayCard,
  disabled = false,
  label = 'Your hand',
}) {
  const legalSet = useMemo(() => new Set(legalCardIds), [legalCardIds]);

  return (
    <section
      aria-label={label}
      className="w-full rounded-2xl bg-[#0F172A] border border-[#D4AF37]/30 px-2 py-3 sm:px-4 shadow-xl"
    >
      <div className="mb-2 flex items-center justify-between px-1">
        <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[#F59E0B]">
          {label} ({cards.length})
        </h2>
        {!disabled && legalCardIds.length > 0 && (
          <span className="text-xs text-[#94A3B8]">
            Tap a highlighted card to play
          </span>
        )}
      </div>

      <div className="flex flex-wrap justify-center gap-1.5 sm:gap-2">
        {cards.map((card) => {
          const isPlayable = legalSet.has(card.id);
          return (
            <Card
              key={card.id}
              card={card}
              playable={isPlayable}
              disabled={disabled}
              onPlay={onPlayCard}
              size="md"
            />
          );
        })}
        {cards.length === 0 && (
          <p className="text-sm text-[#94A3B8] py-4">No cards remaining</p>
        )}
      </div>
    </section>
  );
});

export default Hand;
