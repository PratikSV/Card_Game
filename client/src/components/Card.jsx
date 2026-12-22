import { memo } from 'react';
import { SUIT_LABELS, SUIT_SYMBOLS, isRedSuit } from '../game/constants.js';
import { playSound } from '../utils/soundManager.js';

const Card = memo(function Card({
  card,
  playable = false,
  disabled = false,
  onPlay,
  size = 'md',
  faceDown = false,
  animateIn = false,
  highlightTen = false,
}) {
  const sizeClasses = {
    sm: 'w-12 h-[4.5rem] text-xs rounded-lg',
    md: 'w-14 h-[5.25rem] sm:w-16 sm:h-24 text-sm rounded-xl',
    lg: 'w-16 h-24 sm:w-20 sm:h-28 text-base rounded-xl',
  }[size];

  if (faceDown) {
    return (
      <div
        aria-hidden="true"
        className={`${sizeClasses} shrink-0 border border-[#D4AF37]/70 bg-gradient-to-br from-[#0B1120] via-[#131C2E] to-[#0F2922] shadow-md flex items-center justify-center`}
      >
        <div className="w-3/4 h-3/4 rounded-md border border-[#D4AF37]/40 flex items-center justify-center text-[#F59E0B] text-xs font-bold">
          M
        </div>
      </div>
    );
  }

  const red = isRedSuit(card.suit);
  const suitColor = red ? 'text-[#DC2626]' : 'text-[#0F172A]';
  const symbol = SUIT_SYMBOLS[card.suit];
  const label = `${card.rank} of ${SUIT_LABELS[card.suit]}${card.isTen ? ' (Ten / Mendi)' : ''}`;

  const interactiveClasses =
    playable && !disabled
      ? 'cursor-pointer hover:-translate-y-2 hover:shadow-xl active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] ring-1 ring-[#F59E0B]/60'
      : 'opacity-65 cursor-default';

  const content = (
    <>
      <div className={`w-full flex items-center justify-between leading-none font-extrabold ${suitColor}`}>
        <span>{card.rank}</span>
        <span aria-hidden="true">{symbol}</span>
      </div>
      <div className={`flex-1 flex flex-col items-center justify-center ${suitColor}`}>
        <span className="text-xl sm:text-2xl leading-none" aria-hidden="true">
          {symbol}
        </span>
        {card.isTen && (
          <span className="mt-0.5 text-[9px] font-bold uppercase tracking-wider px-1 rounded bg-[#F59E0B] text-[#0B1120]">
            10
          </span>
        )}
      </div>
      <div className={`w-full flex items-center justify-between leading-none font-extrabold rotate-180 ${suitColor}`}>
        <span>{card.rank}</span>
        <span aria-hidden="true">{symbol}</span>
      </div>
    </>
  );

  const baseClasses = `${sizeClasses} shrink-0 select-none bg-[#FFFFFF] border ${
    highlightTen || card.isTen ? 'border-2 border-[#F59E0B]' : 'border-slate-300'
  } p-1.5 flex flex-col justify-between shadow-md transition-transform duration-150 ${
    animateIn ? 'animate-card-play' : ''
  }`;

  if (onPlay) {
    return (
      <button
        type="button"
        onMouseEnter={() => {
          if (playable && !disabled) {
            playSound('hoverTick');
          }
        }}
        onClick={() => {
          if (playable && !disabled) {
            onPlay(card.id);
          }
        }}
        disabled={!playable || disabled}
        aria-label={playable ? `Play ${label}` : `${label} (not legal this trick)`}
        className={`${baseClasses} ${interactiveClasses}`}
      >
        {content}
      </button>
    );
  }

  return (
    <div aria-label={label} className={baseClasses}>
      {content}
    </div>
  );
});

export default Card;
