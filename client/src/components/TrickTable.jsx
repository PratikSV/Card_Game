import { memo, useMemo } from 'react';
import { Crown, Sparkles } from 'lucide-react';
import {
  BOT_PROFILES,
  DEALER_PROFILE,
  SEAT_LABELS,
  SUIT_LABELS,
  SUIT_SYMBOLS,
  isRedSuit,
  getRotatedSeats,
  getTeamForSeat,
  getTeamLeader,
} from '../game/constants.js';
import { deriveCapturedByTeam } from '../game/engine.js';
import Card from './Card.jsx';

/**
 * Coordinates (in % of the oval table) for each visual position.
 * Index 0 is ALWAYS the local viewer (bottom). Remaining positions go counter-clockwise.
 */
const VISUAL_SLOTS_4 = [
  { key: 'bottom', seatPos: { left: '50%', bottom: '2.5%', transform: 'translateX(-50%)' }, trickPos: { left: '50%', top: '71%' }, flyTo: { x: 0, y: 120 }, dealVec: { x: 0, y: 310 } },
  { key: 'right', seatPos: { right: '1.5%', top: '50%', transform: 'translateY(-50%)' }, trickPos: { left: '66%', top: '50%' }, flyTo: { x: 185, y: 0 }, dealVec: { x: 280, y: 165 } },
  { key: 'top', seatPos: { left: '50%', top: '2.5%', transform: 'translateX(-50%)' }, trickPos: { left: '50%', top: '29%' }, flyTo: { x: 0, y: -110 }, dealVec: { x: 0, y: 75 } },
  { key: 'left', seatPos: { left: '1.5%', top: '50%', transform: 'translateY(-50%)' }, trickPos: { left: '34%', top: '50%' }, flyTo: { x: -185, y: 0 }, dealVec: { x: -280, y: 165 } },
];

const VISUAL_SLOTS_6 = [
  { key: 'bottom', seatPos: { left: '50%', bottom: '2.5%', transform: 'translateX(-50%)' }, trickPos: { left: '50%', top: '74%' }, flyTo: { x: 0, y: 125 }, dealVec: { x: 0, y: 325 } },
  { key: 'bottom-right', seatPos: { right: '2%', bottom: '15%' }, trickPos: { left: '66.5%', top: '61%' }, flyTo: { x: 190, y: 78 }, dealVec: { x: 270, y: 245 } },
  { key: 'top-right', seatPos: { right: '2%', top: '14%' }, trickPos: { left: '66.5%', top: '39%' }, flyTo: { x: 190, y: -70 }, dealVec: { x: 260, y: 110 } },
  { key: 'top', seatPos: { left: '50%', top: '2.5%', transform: 'translateX(-50%)' }, trickPos: { left: '50%', top: '27%' }, flyTo: { x: 0, y: -110 }, dealVec: { x: 0, y: 75 } },
  { key: 'top-left', seatPos: { left: '2%', top: '14%' }, trickPos: { left: '33.5%', top: '39%' }, flyTo: { x: -190, y: -70 }, dealVec: { x: -260, y: 110 } },
  { key: 'bottom-left', seatPos: { left: '2%', bottom: '15%' }, trickPos: { left: '33.5%', top: '61%' }, flyTo: { x: -190, y: 78 }, dealVec: { x: -270, y: 245 } },
];

/**
 * Circular avatar with optional SVG turn countdown ring.
 */
const PlayerAvatar = memo(function PlayerAvatar({
  seat,
  team,
  isActive,
  isWinner,
  turnProgress = null, // 0..1 when timer enabled & active
  turnSecondsLeft = null,
  size = 36,
}) {
  const profile = BOT_PROFILES[seat] || {
    initials: SEAT_LABELS[seat]?.slice(0, 2).toUpperCase() || 'PL',
    color: team === 'A' ? '#0e7490' : '#be123c',
    accent: team === 'A' ? '#22d3ee' : '#fb7185',
  };

  const stroke = 3;
  const r = (size + 8 - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const showTimer = isActive && turnProgress !== null;
  const ringColor =
    turnSecondsLeft !== null && turnSecondsLeft <= 5
      ? '#f43f5e'
      : turnSecondsLeft !== null && turnSecondsLeft <= 10
        ? '#f59e0b'
        : '#f3d678';
  const dashOffset = showTimer ? circumference * (1 - Math.max(0, Math.min(1, turnProgress))) : 0;

  return (
    <div
      className="relative shrink-0 flex items-center justify-center"
      style={{ width: `${size + 8}px`, height: `${size + 8}px` }}
    >
      {/* Active circular countdown / highlight ring */}
      <svg
        viewBox={`0 0 ${size + 8} ${size + 8}`}
        className="absolute inset-0 -rotate-90 pointer-events-none"
        aria-hidden="true"
      >
        <circle
          cx={(size + 8) / 2}
          cy={(size + 8) / 2}
          r={r}
          fill="none"
          stroke={isWinner ? '#fde047' : isActive ? 'rgba(243,214,120,0.28)' : 'rgba(255,255,255,0.12)'}
          strokeWidth={isActive || isWinner ? stroke : 1.5}
        />
        {showTimer && (
          <circle
            cx={(size + 8) / 2}
            cy={(size + 8) / 2}
            r={r}
            fill="none"
            stroke={ringColor}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{ transition: 'stroke-dashoffset 100ms linear, stroke 200ms ease' }}
          />
        )}
      </svg>

      {/* Avatar circle */}
      <div
        className={`rounded-full flex items-center justify-center font-black text-white shadow-inner select-none ${
          isActive ? 'ring-1 ring-[#f3d678]/60' : ''
        }`}
        style={{
          width: `${size}px`,
          height: `${size}px`,
          fontSize: `${Math.round(size * 0.34)}px`,
          background: `radial-gradient(circle at 30% 25%, ${profile.accent} 0%, ${profile.color} 68%, #09131f 100%)`,
        }}
      >
        {profile.initials}
      </div>

      {/* Numeric seconds badge when countdown active */}
      {showTimer && turnSecondsLeft !== null && (
        <span
          className="absolute -bottom-1 -right-1 rounded-full bg-[#0b1120] border border-[#f3d678] px-1 text-[8px] font-black text-[#f3d678] leading-tight tabular-nums"
          aria-live="off"
        >
          {Math.ceil(turnSecondsLeft)}
        </span>
      )}
    </div>
  );
});

/**
 * Compact fan of face-down Bicycle-ratio cards representing an opponent's remaining hand.
 */
const OpponentCardFan = memo(function OpponentCardFan({ count, compact = false }) {
  if (!count || count <= 0) return null;
  const visibleCount = Math.min(count, compact ? 5 : 7);
  const spread = compact ? 5 : 6;
  const cardW = compact ? 22 : 26;
  const cardH = Math.round(cardW * 1.4);

  return (
    <div
      className="relative flex items-center justify-center shrink-0 pointer-events-none"
      style={{
        width: `${(visibleCount - 1) * spread + cardW}px`,
        height: `${cardH + 2}px`,
      }}
      aria-hidden="true"
    >
      {Array.from({ length: visibleCount }, (_, i) => {
        const offset = i - (visibleCount - 1) / 2;
        return (
          <div
            key={i}
            className="absolute top-0"
            style={{
              left: `${i * spread}px`,
              transform: `rotate(${offset * 3.5}deg) translateY(${Math.abs(offset) * 0.8}px)`,
              zIndex: i + 1,
            }}
          >
            <Card
              faceDown
              size="xs"
              style={{ width: `${cardW}px`, height: `${cardH}px` }}
            />
          </div>
        );
      })}
    </div>
  );
});

/**
 * Captured trick pile (face-down stack) + extracted 10s (face-up) displayed beside a team leader.
 */
const TeamCapturePile = memo(function TeamCapturePile({
  team,
  tricks,
  tens,
  isReceiving = false,
}) {
  const isTeamA = team === 'A';
  const stackLayers = Math.min(tricks, 4);
  const badgeColor = isTeamA
    ? 'border-[#22d3ee]/60 text-[#22d3ee]'
    : 'border-[#f43f5e]/60 text-[#f43f5e]';

  if (tricks === 0 && tens.length === 0 && !isReceiving) {
    return (
      <div
        className={`flex items-center gap-1 rounded-lg border border-dashed ${badgeColor} bg-[#061812]/55 px-1.5 py-1 text-[9px] font-bold opacity-65`}
        aria-label={`Team ${team} captured tricks: 0`}
      >
        <span>T{team}</span>
        <span className="text-[#94a3b8]">0</span>
      </div>
    );
  }

  return (
    <div
      data-testid={`team-${team}-pile`}
      className={`
        flex items-center gap-1.5 rounded-xl border px-1.5 py-1
        bg-[#08151f]/90 shadow-lg transition-transform duration-300
        ${badgeColor}
        ${isReceiving ? 'scale-110 ring-2 ring-[#f3d678]' : ''}
      `}
      aria-label={`Team ${team}: ${tricks} tricks captured, ${tens.length} tens`}
    >
      {/* Face-down normal trick stack */}
      <div className="relative w-[26px] h-[36px] shrink-0">
        {stackLayers === 0 ? (
          <div className="w-full h-full rounded-[4px] border border-dashed border-white/25 bg-black/25" />
        ) : (
          Array.from({ length: stackLayers }, (_, idx) => (
            <div
              key={idx}
              className="absolute inset-0"
              style={{
                transform: `translate(${idx * 1.4}px, ${-idx * 1.1}px)`,
                zIndex: idx + 1,
              }}
            >
              <Card faceDown size="xs" className="!w-[24px] !h-[34px]" />
            </div>
          ))
        )}
        <span className="absolute -bottom-1 -right-1 z-20 rounded-full bg-[#0b1120] border border-[#d4af37] px-1 text-[8px] font-black text-[#f3d678] leading-tight">
          {tricks}
        </span>
      </div>

      {/* Extracted face-up 10s (Mendis) */}
      {tens.length > 0 && (
        <div
          className="flex items-center -space-x-2.5 pl-0.5"
          data-testid={`team-${team}-tens`}
        >
          {tens.map((tenCard, idx) => (
            <div
              key={tenCard.id}
              className="mendicot-ten-pop relative"
              style={{ zIndex: idx + 1 }}
            >
              <Card
                card={tenCard}
                size="xs"
                highlightTen
                className="!w-[26px] !h-[36px] ring-1 ring-[#f3d678]"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
});

const VirtualDealer = memo(function VirtualDealer({
  dealPhase = 'idle',
  playerCount = 4,
  dealTargets = [],
}) {
  const isShuffling = dealPhase === 'shuffling';
  const isDealing = dealPhase === 'dealing';
  const deckSize = playerCount === 6 ? 48 : 52;

  const statusMessage = isShuffling
    ? `Shuffling the ${deckSize}-card deck...`
    : isDealing
      ? `Dealing cards to all ${playerCount} players...`
      : `${deckSize}-card deck ready`;

  return (
    <div
      className="relative z-30 w-full flex items-center justify-center mb-1.5"
      aria-label={`Virtual Dealer ${DEALER_PROFILE.name}`}
    >
      <div className="flex items-center gap-3 rounded-2xl border border-[#d4af37]/70 bg-gradient-to-r from-[#0a1322]/95 via-[#122238]/95 to-[#0a1322]/95 px-4 py-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.65)]">
        {/* Large dealer portrait avatar */}
        <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#fde68a] via-[#c79124] to-[#4a3208] flex items-center justify-center text-sm font-black text-[#0b1120] ring-2 ring-[#f3d678] shadow-lg shrink-0">
          {DEALER_PROFILE.initials}
        </div>

        <div className="leading-tight">
          <div className="flex items-center gap-1.5">
            <span className="text-sm font-black text-[#f3d678] tracking-wide">
              {DEALER_PROFILE.name}
            </span>
            <span className="rounded-full bg-[#f3d678]/15 border border-[#f3d678]/50 px-1.5 py-[1px] text-[9px] font-bold uppercase tracking-wider text-[#fde68a]">
              {DEALER_PROFILE.role}
            </span>
          </div>
          <div
            className={`text-[11px] font-semibold mt-0.5 ${
              isShuffling || isDealing ? 'text-[#fde68a] animate-pulse' : 'text-[#cbd5e1]'
            }`}
            aria-live="polite"
          >
            {statusMessage}
          </div>
        </div>

        {/* Clearly visible deck shoe */}
        <div className="relative w-[38px] h-[50px] ml-2 shrink-0 flex items-center justify-center">
          <div className={isShuffling ? 'mendicot-deck-shuffle-left absolute' : 'absolute -translate-x-[3px] -translate-y-[2px]'}>
            <Card faceDown size="xs" className="!w-[30px] !h-[42px]" />
          </div>
          <div className={isShuffling ? 'mendicot-deck-shuffle-right absolute' : 'absolute translate-x-[0px] translate-y-[0px]'}>
            <Card faceDown size="xs" className="!w-[30px] !h-[42px]" />
          </div>
          <div className="absolute translate-x-[3px] translate-y-[2px]">
            <Card faceDown size="xs" className="!w-[30px] !h-[42px]" />
          </div>

          {/* Animated dealing cards flying from deck to every player seat */}
          {isDealing && (
            <div className="pointer-events-none absolute inset-0" aria-hidden="true">
              {dealTargets.map((target, idx) => (
                <div
                  key={`${target.key}-${idx}`}
                  className="mendicot-deal-fly absolute left-0 top-0"
                  style={{
                    '--deal-x': `${target.dealVec.x}px`,
                    '--deal-y': `${target.dealVec.y}px`,
                    animationDelay: `${idx * 130}ms`,
                  }}
                >
                  <Card faceDown size="xs" className="!w-[32px] !h-[45px]" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

const SeatBadge = memo(function SeatBadge({
  seat,
  name,
  team,
  isActive,
  isBotThinking,
  isWinner,
  isLeader,
  isViewer,
  cardCount,
  captured,
  isReceivingTeam,
  turnProgress,
  turnSecondsLeft,
  compact = false,
}) {
  const isTeamA = team === 'A';
  const teamBorder = isTeamA ? 'border-[#22d3ee]/60' : 'border-[#f43f5e]/60';
  const teamText = isTeamA ? 'text-[#22d3ee]' : 'text-[#f43f5e]';

  return (
    <div className="flex items-center gap-1.5">
      {!isViewer && <OpponentCardFan count={cardCount} compact={compact} />}

      <div
        className={`
          flex items-center gap-1.5 rounded-xl border bg-[#0c1624]/95 shadow-lg transition-all duration-300
          ${compact ? 'pl-1 pr-2 py-1' : 'pl-1.5 pr-2.5 py-1'}
          ${teamBorder}
          ${isActive ? 'mendicot-active-player scale-[1.03]' : ''}
          ${isWinner ? 'border-[#fde047] shadow-[0_0_22px_rgba(253,224,71,0.55)]' : ''}
        `}
      >
        <PlayerAvatar
          seat={seat}
          team={team}
          isActive={isActive}
          isWinner={isWinner}
          turnProgress={turnProgress}
          turnSecondsLeft={turnSecondsLeft}
          size={compact ? 28 : 32}
        />

        <div className="min-w-0 leading-tight">
          <div className="flex items-center gap-1">
            <span className={`truncate max-w-[66px] sm:max-w-[92px] text-[10px] sm:text-[11px] font-bold ${teamText}`}>
              {name}
            </span>
            {isBotThinking && (
              <span className="mendicot-thinking-dots inline-flex items-center gap-[2px]" aria-label="Thinking">
                <span />
                <span />
                <span />
              </span>
            )}
            {!isBotThinking && isActive && (
              <span className="rounded-full bg-[#f59e0b] px-1.5 py-[1px] text-[7px] font-black uppercase text-[#0b1120]">
                Turn
              </span>
            )}
            {!isActive && isWinner && (
              <span className="rounded-full bg-emerald-400 px-1.5 py-[1px] text-[7px] font-black uppercase text-[#0b1120]">
                Won
              </span>
            )}
          </div>
          <div className="flex items-center justify-between gap-2 text-[9px] text-[#94a3b8]">
            <span>
              {SEAT_LABELS[seat]} • T{team}
              {isLeader ? ' ★' : ''}
            </span>
            <span className="font-semibold text-[#cbd5e1]">{cardCount}</span>
          </div>
        </div>
      </div>

      {isLeader && captured && (
        <TeamCapturePile
          team={team}
          tricks={captured.tricks}
          tens={captured.tens}
          isReceiving={isReceivingTeam}
        />
      )}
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
  playerCount = 4,
  viewerSeat = 'south',
  capturedByTeam = null,
  completedTricks = [],
  mode = 'solo',
  dealPhase = 'idle',
  isDealing = false,
  turnTimerSeconds = 0,
  turnSecondsLeft = null,
}) {
  const count = playerCount === 6 ? 6 : 4;
  const visualSlots = count === 6 ? VISUAL_SLOTS_6 : VISUAL_SLOTS_4;
  const resolvedDealPhase = dealPhase !== 'idle' ? dealPhase : isDealing ? 'dealing' : 'idle';
  const dealingActive = resolvedDealPhase !== 'idle';

  const rotatedSeats = useMemo(
    () => getRotatedSeats(viewerSeat, count),
    [viewerSeat, count]
  );

  const seatToSlot = useMemo(() => {
    const map = {};
    rotatedSeats.forEach((seat, idx) => {
      map[seat] = visualSlots[idx];
    });
    return map;
  }, [rotatedSeats, visualSlots]);

  const leaderA = getTeamLeader('A', count);
  const leaderB = getTeamLeader('B', count);

  const resolvedCaptured = useMemo(() => {
    if (capturedByTeam && capturedByTeam.A && capturedByTeam.B) {
      return capturedByTeam;
    }
    return deriveCapturedByTeam(completedTricks);
  }, [capturedByTeam, completedTricks]);

  const playBySeat = useMemo(() => {
    const map = {};
    for (const play of currentTrick || []) {
      map[play.seat] = play.card;
    }
    return map;
  }, [currentTrick]);

  const winningSeat = phase === 'trick_end' ? lastTrick?.winner : null;
  const winningTeam = phase === 'trick_end' ? lastTrick?.winningTeam : null;
  const winningLeaderSeat =
    winningTeam === 'A' ? leaderA : winningTeam === 'B' ? leaderB : null;
  const flyTarget = winningLeaderSeat
    ? seatToSlot[winningLeaderSeat]?.flyTo || { x: 0, y: 0 }
    : { x: 0, y: 0 };

  const trumpRed = trumpSuit ? isRedSuit(trumpSuit) : false;

  const turnProgress =
    turnTimerSeconds > 0 && turnSecondsLeft !== null
      ? turnSecondsLeft / turnTimerSeconds
      : null;

  return (
    <div className="w-full flex flex-col items-center">
      {/* Large Virtual Dealer podium ABOVE the oval table (never overlaps North player) */}
      <VirtualDealer
        dealPhase={resolvedDealPhase}
        playerCount={count}
        dealTargets={visualSlots}
      />

      <div
        className={`
          mendicot-table
          relative w-full overflow-visible
          ${count === 6 ? 'mendicot-table-6p' : ''}
        `}
        data-player-count={count}
        data-viewer-seat={viewerSeat}
      >
        {/* Felt radial highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] bg-[radial-gradient(circle_at_center,rgba(212,175,55,0.14)_0%,transparent_65%)]"
        />

        {/* Seats around the oval table */}
        {rotatedSeats.map((seat, idx) => {
          const slot = visualSlots[idx];
          const team = getTeamForSeat(seat, count);
          const isLeader = seat === leaderA || seat === leaderB;
          const isViewer = idx === 0;
          const hand = hands[seat] || [];
          const isActive = !dealingActive && phase === 'playing' && currentTurn === seat;
          const isBotThinking = isActive && mode === 'solo' && seat !== viewerSeat;

        return (
          <div
            key={seat}
            className="absolute z-20"
            style={slot.seatPos}
            data-seat={seat}
            data-visual-slot={slot.key}
          >
            <SeatBadge
              seat={seat}
              name={playerNames[seat] || SEAT_LABELS[seat]}
              team={team}
              isActive={isActive}
              isBotThinking={isBotThinking}
              isWinner={winningSeat === seat}
              isLeader={isLeader}
              isViewer={isViewer}
              cardCount={hand.length}
              captured={isLeader ? resolvedCaptured[team] : null}
              isReceivingTeam={phase === 'trick_end' && winningTeam === team}
              turnProgress={isActive && !isBotThinking ? turnProgress : null}
              turnSecondsLeft={isActive && !isBotThinking ? turnSecondsLeft : null}
              compact={count === 6}
            />
          </div>
        );
      })}

      {/* Center played-card slots */}
      <div className="pointer-events-none absolute inset-0 z-10">
        {rotatedSeats.map((seat, idx) => {
          const slot = visualSlots[idx];
          const card = playBySeat[seat];
          const isWinningCard = winningSeat === seat && Boolean(card);
          const isFlying = phase === 'trick_end' && Boolean(card);

          return (
            <div
              key={`slot-${seat}`}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={slot.trickPos}
            >
              {!card ? (
                <div
                  aria-hidden="true"
                  className="w-[3.4rem] h-[4.76rem] sm:w-[4.1rem] sm:h-[5.74rem] rounded-[7px] border border-dashed border-[#d4af37]/25 bg-[#051b14]/35 flex items-center justify-center text-[9px] font-bold text-[#94a3b8]/45"
                >
                  {SEAT_LABELS[seat].slice(0, 2).toUpperCase()}
                </div>
              ) : (
                <div
                  key={card.id}
                  className={`relative ${
                    isFlying ? 'mendicot-trick-fly' : 'mendicot-played-card'
                  } ${isWinningCard ? 'z-30 mendicot-winning-card' : 'z-10'}`}
                  style={
                    isFlying
                      ? {
                          '--fly-x': `${flyTarget.x}px`,
                          '--fly-y': `${flyTarget.y}px`,
                        }
                      : undefined
                  }
                >
                  <Card
                    card={card}
                    size="sm"
                    highlightTen={card.isTen}
                    className={
                      isWinningCard
                        ? 'ring-2 ring-[#fde047] shadow-[0_0_26px_rgba(253,224,71,0.85)]'
                        : ''
                    }
                  />
                  {isWinningCard && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 inline-flex items-center gap-0.5 rounded-full bg-gradient-to-r from-[#f59e0b] to-[#fde047] px-2 py-[1px] text-[8px] font-black text-[#0b1120] shadow-lg whitespace-nowrap">
                      <Crown className="w-2.5 h-2.5" aria-hidden="true" />
                      WIN
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {/* Clear Trump Suit (Hukum) Announcement Banner / Trick Winner */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-40 flex items-center justify-center text-center">
          {trumpJustSetInTrick && trumpSuit ? (
            <div
              role="status"
              aria-live="assertive"
              className="mendicot-trump-banner rounded-2xl border-2 border-[#fde047] bg-gradient-to-b from-[#172536]/95 to-[#0b1320]/95 px-4 py-2 shadow-[0_0_32px_rgba(245,158,11,0.65)]"
            >
              <div className="flex items-center justify-center gap-1 text-[9px] font-black uppercase tracking-[0.2em] text-[#f3d678]">
                <Sparkles className="w-3 h-3" aria-hidden="true" />
                Hukum Revealed
              </div>
              <div className="mt-0.5 flex items-center justify-center gap-1.5 text-lg sm:text-xl font-black">
                <span
                  className={`inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#faf5e8] shadow ${
                    trumpRed ? 'text-[#dc2626]' : 'text-[#0f172a]'
                  }`}
                >
                  {SUIT_SYMBOLS[trumpSuit]}
                </span>
                <span className="text-[#f8fafc]">{SUIT_LABELS[trumpSuit]}</span>
              </div>
            </div>
          ) : phase === 'trick_end' && lastTrick ? (
            <div className="rounded-xl bg-[#0c1624]/95 border border-[#f3d678] px-3 py-1.5 text-[10px] sm:text-xs font-bold text-[#f3d678] shadow-xl whitespace-nowrap">
              {playerNames[lastTrick.winner]} • Team {lastTrick.winningTeam}
              {lastTrick.tensWon > 0 && (
                <span className="ml-1.5 text-[#fde047]">
                  +{lastTrick.tensWon} {lastTrick.tensWon === 1 ? 'Ten' : 'Tens'}!
                </span>
              )}
            </div>
          ) : (
            <div className="w-8 h-8 rounded-full border border-[#d4af37]/35 bg-[#061c15]/80 flex items-center justify-center shadow-inner">
              <Crown className="w-3.5 h-3.5 text-[#f3d678]/80" aria-hidden="true" />
            </div>
          )}
        </div>
      </div>
      </div>
    </div>
  );
});

export default TrickTable;
