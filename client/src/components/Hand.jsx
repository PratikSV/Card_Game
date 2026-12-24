import { memo, useMemo } from 'react';
import { SUITS, SUIT_LABELS, SUIT_SYMBOLS, isRedSuit } from '../game/constants.js';
import Card from './Card.jsx';

const Hand = memo(function Hand({
  cards,
  legalCardIds,
  onPlayCard,
  disabled = false,
  dealPhase = 'idle',
  isDealing = false,
  ledSuit = null,
  trumpSuit = null,
  selectedHukumSuit = null,
  onSelectHukumSuit = null,
  label = 'Your hand',
}) {
  const legalSet = useMemo(() => new Set(legalCardIds), [legalCardIds]);
  const dealingActive = isDealing || dealPhase !== 'idle';

  const count = cards.length;
  // Reduced overlap so larger Bicycle cards keep their ranks & pips readable
  const overlapPx =
    count >= 12 ? -24 : count >= 10 ? -18 : count >= 8 ? -12 : count >= 5 ? -6 : 4;
  const stepAngle = count >= 12 ? 1.85 : count >= 8 ? 2.4 : 2.9;
  const arcDrop = count >= 12 ? 1.65 : count >= 8 ? 1.9 : 2.1;

  const hasLedSuit = Boolean(ledSuit);
  const canFollowLed = useMemo(
    () => (ledSuit ? cards.some((c) => c.suit === ledSuit) : false),
    [cards, ledSuit]
  );

  // Player is void in the led suit while no trump is set yet -> choosing this card sets Hukum!
  const isChoosingHukum =
    !dealingActive && !disabled && trumpSuit === null && hasLedSuit && !canFollowLed && cards.length > 0;

  const suitCounts = useMemo(() => {
    const counts = { spades: 0, hearts: 0, diamonds: 0, clubs: 0 };
    for (const c of cards) {
      counts[c.suit] = (counts[c.suit] || 0) + 1;
    }
    return counts;
  }, [cards]);

  const maxSuitCount = useMemo(
    () => Math.max(0, ...Object.values(suitCounts)),
    [suitCounts]
  );

  const recommendedSuit = useMemo(() => {
    if (maxSuitCount === 0) return null;
    return SUITS.find((s) => suitCounts[s] === maxSuitCount) || null;
  }, [suitCounts, maxSuitCount]);

  return (
    <section
      aria-label={label}
      className="relative w-full rounded-2xl bg-[#09121d]/85 border border-[#d4af37]/30 px-2 pt-2 pb-1.5 sm:px-4 sm:pt-2.5 sm:pb-2 shadow-[0_8px_28px_rgba(0,0,0,0.5)] backdrop-blur-xs"
    >
      {/* Header row with clear Follow Suit / Void status */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 mb-1">
        <h2 className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-[#f3d678]">
          {label} <span className="text-[#94a3b8] font-semibold">({count})</span>
        </h2>

        {dealPhase === 'shuffling' ? (
          <span className="text-[11px] font-bold text-[#f3d678] animate-pulse">
            Dealer is shuffling the deck...
          </span>
        ) : dealingActive ? (
          <span className="text-[11px] font-bold text-[#f3d678] animate-pulse">
            Dealer is dealing cards...
          </span>
        ) : !disabled && hasLedSuit ? (
          canFollowLed ? (
            <span
              data-testid="follow-suit-indicator"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#f3d678]/60 bg-[#131f33] px-2.5 py-0.5 text-[11px] font-bold text-[#f8fafc] shadow-sm"
            >
              <span>Follow {SUIT_LABELS[ledSuit]}</span>
              <span
                className={`inline-flex items-center justify-center w-4 h-4 rounded bg-[#faf5e8] text-xs font-black leading-none ${
                  isRedSuit(ledSuit) ? 'text-[#dc2626]' : 'text-[#0f172a]'
                }`}
                aria-hidden="true"
              >
                {SUIT_SYMBOLS[ledSuit]}
              </span>
            </span>
          ) : (
            <span
              data-testid="void-suit-indicator"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#f59e0b] bg-[#f59e0b]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#fde68a]"
            >
              <span>No {SUIT_LABELS[ledSuit]}</span>
              <span aria-hidden="true">{SUIT_SYMBOLS[ledSuit]}</span>
              <span>— Play any card</span>
            </span>
          )
        ) : !disabled && legalCardIds.length > 0 ? (
          <span className="rounded-full border border-[#22d3ee]/40 bg-[#0d2230] px-2.5 py-0.5 text-[11px] font-semibold text-[#67e8f9]">
            Lead any card
          </span>
        ) : (
          <span className="text-[10px] sm:text-[11px] text-[#94a3b8]">
            Waiting for turn
          </span>
        )}
      </div>

      {/* Hukumi (Trump Suit) Selection Panel when void before trump is set */}
      {isChoosingHukum && (
        <div
          role="region"
          aria-label="Choose Hukum trump suit"
          className="mb-2 rounded-xl border border-[#f3d678]/60 bg-[#0e1b2c]/95 px-2.5 py-2 shadow-lg"
        >
          <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1.5">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#f3d678]">
              Set Hukum (Trump Suit)
            </span>
            <span className="text-[10px] text-[#cbd5e1]">
              {selectedHukumSuit
                ? `Play a ${SUIT_LABELS[selectedHukumSuit]} card to set Hukum`
                : 'Choose a suit or play any card to reveal Hukum'}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {SUITS.map((suit) => {
              const qty = suitCounts[suit];
              const isRec = suit === recommendedSuit && qty > 0;
              const isSelected = selectedHukumSuit === suit;
              const red = isRedSuit(suit);
              const hasSuit = qty > 0;

              return (
                <button
                  key={suit}
                  type="button"
                  disabled={!hasSuit}
                  onClick={() =>
                    onSelectHukumSuit &&
                    onSelectHukumSuit(isSelected ? null : suit)
                  }
                  className={`relative flex items-center justify-between rounded-xl border px-3 py-2 text-left transition-all ${
                    !hasSuit
                      ? 'border-[#334155] bg-[#0a1320] text-[#64748b] cursor-not-allowed'
                      : isSelected
                        ? 'border-[#fde047] bg-[#f59e0b]/20 ring-2 ring-[#f3d678] shadow-[0_0_16px_rgba(243,214,120,0.35)] cursor-pointer'
                        : isRec
                          ? 'border-[#f3d678] bg-[#16273d] hover:bg-[#1e3450] cursor-pointer'
                          : 'border-[#334155] bg-[#111e30] hover:border-[#d4af37]/60 cursor-pointer'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#faf5e8] text-xl font-black shadow ${
                        red ? 'text-[#dc2626]' : 'text-[#0f172a]'
                      }`}
                      aria-hidden="true"
                    >
                      {SUIT_SYMBOLS[suit]}
                    </span>
                    <div>
                      <div className="text-xs font-extrabold text-[#f8fafc] leading-tight">
                        {SUIT_LABELS[suit]}
                      </div>
                      <div className="text-[10px] font-semibold text-[#cbd5e1]">
                        {qty} {qty === 1 ? 'card' : 'cards'}
                      </div>
                    </div>
                  </div>
                  {isRec && (
                    <span className="absolute -top-2 right-2 rounded-full bg-gradient-to-r from-[#f59e0b] to-[#fde047] px-1.5 py-[1px] text-[8px] font-black uppercase text-[#0b1120] shadow">
                      Best
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Curved overlapping player hand — ALL cards kept at FULL opacity */}
      <div className="flex justify-center items-end overflow-visible pt-4 pb-1 sm:pt-5 sm:pb-1.5 px-2 min-h-[120px] sm:min-h-[142px]">
        {cards.map((card, index) => {
          const isPlayable = !dealingActive && legalSet.has(card.id);
          const isHukumPick =
            isChoosingHukum && selectedHukumSuit && card.suit === selectedHukumSuit;
          const offset = index - (count - 1) / 2;
          const angle = offset * stepAngle;
          const drop = offset * offset * (arcDrop * 0.28);

          return (
            <div
              key={card.id}
              className={`mendicot-fan-card ${
                isPlayable ? 'mendicot-fan-card-playable' : ''
              } ${isHukumPick ? 'mendicot-fan-card-hukum-pick' : ''}`}
              style={{
                '--fan-angle': `${angle}deg`,
                '--fan-drop': `${drop}px`,
                '--fan-overlap': `${index === 0 ? 0 : overlapPx}px`,
                '--deal-delay': `${dealingActive ? index * 75 : index * 25}ms`,
                zIndex: index + 1,
              }}
            >
              <Card
                card={card}
                playable={isPlayable}
                disabled={disabled || dealingActive}
                onPlay={onPlayCard}
                size="md"
                highlightTen={card.isTen && isPlayable}
              />
            </div>
          );
        })}

        {count === 0 && (
          <p className="text-xs sm:text-sm text-[#94a3b8] py-5">
            No cards remaining
          </p>
        )}
      </div>
    </section>
  );
});

export default Hand;
