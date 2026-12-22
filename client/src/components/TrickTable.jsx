import { memo } from 'react';
import { Shield, Sparkles, Crown } from 'lucide-react';
import { SEAT_LABELS, TEAMS, SUIT_SYMBOLS, isRedSuit } from '../game/constants.js';
import Card from './Card.jsx';

const SeatBadge = memo(function SeatBadge({
  seat,
  name,
  isActive,
  cardCount,
  isWinner,
}) {
  const team = TEAMS[seat];
  const isTeamA = team === 'A';
  const teamBorder = isTeamA ? 'border-[#22D3EE]' : 'border-[#FF4D8D]';
  const teamText = isTeamA ? 'text-[#22D3EE]' : 'text-[#FF4D8D]';

  return (
    <div
      className={`rounded-xl border-2 px-2.5 py-1.5 sm:px-3 sm:py-2 bg-[#111827]/75 transition-all ${teamBorder} ${
        isActive ? 'animate-active-glow scale-[1.03]' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className={`inline-flex items-center gap-1 text-xs font-extrabold ${teamText}`}>
          {isTeamA ? (
            <Sparkles className="w-3 h-3 shrink-0" aria-hidden="true" />
          ) : (
            <Shield className="w-3 h-3 shrink-0" aria-hidden="true" />
          )}
          <span className="truncate max-w-[96px] sm:max-w-[140px]">{name}</span>
        </span>
        {isActive && (
          <span className="rounded bg-[#FFC531] px-1.5 py-0.5 text-[10px] font-black uppercase text-[#111827]">
            Turn
          </span>
        )}
        {!isActive && isWinner && (
          <span className="rounded bg-emerald-400 px-1.5 py-0.5 text-[10px] font-black uppercase text-[#111827]">
            Won
          </span>
        )}
      </div>
      <div className="mt-0.5 flex items-center justify-between gap-2 text-[11px] text-[#FFF8E7]/80">
        <span>
          {SEAT_LABELS[seat]} • Team {team}
        </span>
        <span>{cardCount} left</span>
      </div>
    </div>
  );
});

const TrickTable = memo(function TrickTable({
  playerNames,
  hands,
  currentTurn,
  currentTrick,
  phase,
  lastTrick,
  trumpSuit,
  trumpJustSetInTrick,
}) {
  const playBySeat = {};
  for (const play of currentTrick) {
    playBySeat[play.seat] = play.card;
  }

  const winningSeat = phase === 'trick_end' ? lastTrick?.winner : null;
  const trumpRed = trumpSuit ? isRedSuit(trumpSuit) : false;

  const renderSlot = (seat) => {
    const card = playBySeat[seat];
    if (!card) {
      return (
        <div
          aria-hidden="true"
          className="w-14 h-[5.25rem] sm:w-16 sm:h-24 rounded-xl border-2 border-dashed border-[#FFF8E7]/25 bg-black/10 flex items-center justify-center text-[10px] font-bold uppercase text-[#FFF8E7]/45"
        >
          {SEAT_LABELS[seat][0]}
        </div>
      );
    }
    return (
      <div className="relative">
        <Card
          key={card.id}
          card={card}
          size="md"
          animateIn
          highlightTen={card.isTen}
        />
        {winningSeat === seat && (
          <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full bg-[#FFC531] px-2 py-0.5 text-[10px] font-black text-[#111827] shadow">
            WIN
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="relative w-full rounded-3xl border-4 border-[#FFC531] bg-[#0F766E] p-3 sm:p-5 shadow-2xl">
      {/* Subtle radial sheen on table */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[20px] bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.12)_0%,transparent_65%)]"
      />

      <div className="relative z-10 flex flex-col items-center gap-2 sm:gap-3">
        {/* North */}
        <SeatBadge
          seat="north"
          name={playerNames.north}
          isActive={phase === 'playing' && currentTurn === 'north'}
          isWinner={winningSeat === 'north'}
          cardCount={hands.north.length}
        />

        {/* Middle row: West | Trick Area | East */}
        <div className="w-full grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4">
          <div className="flex justify-start">
            <SeatBadge
              seat="west"
              name={playerNames.west}
              isActive={phase === 'playing' && currentTurn === 'west'}
              isWinner={winningSeat === 'west'}
              cardCount={hands.west.length}
            />
          </div>

          {/* Center trick cards in diamond */}
          <div className="grid grid-cols-3 grid-rows-3 items-center justify-items-center gap-1 sm:gap-1.5 min-w-[168px] sm:min-w-[220px]">
            <div />
            {renderSlot('north')}
            <div />

            {renderSlot('west')}
            <div className="flex flex-col items-center justify-center text-center px-1">
              {trumpJustSetInTrick && trumpSuit ? (
                <div className="rounded-lg bg-[#FFC531] px-2 py-1 text-[10px] sm:text-xs font-black text-[#111827] shadow animate-card-play">
                  Hukum!{' '}
                  <span className={trumpRed ? 'text-[#D7263D]' : 'text-[#111827]'}>
                    {SUIT_SYMBOLS[trumpSuit]}
                  </span>
                </div>
              ) : phase === 'trick_end' && lastTrick ? (
                <div className="rounded-lg bg-[#111827]/80 border border-[#FFC531] px-2 py-1 text-[10px] sm:text-xs font-bold text-[#FFC531]">
                  {playerNames[lastTrick.winner]} takes trick
                </div>
              ) : (
                <div className="w-9 h-9 rounded-full border border-[#FFC531]/40 bg-[#111827]/30 flex items-center justify-center">
                  <Crown className="w-4 h-4 text-[#FFC531]/80" aria-hidden="true" />
                </div>
              )}
            </div>
            {renderSlot('east')}

            <div />
            {renderSlot('south')}
            <div />
          </div>

          <div className="flex justify-end">
            <SeatBadge
              seat="east"
              name={playerNames.east}
              isActive={phase === 'playing' && currentTurn === 'east'}
              isWinner={winningSeat === 'east'}
              cardCount={hands.east.length}
            />
          </div>
        </div>

        {/* South */}
        <SeatBadge
          seat="south"
          name={playerNames.south}
          isActive={phase === 'playing' && currentTurn === 'south'}
          isWinner={winningSeat === 'south'}
          cardCount={hands.south.length}
        />
      </div>
    </div>
  );
});

export default TrickTable;
