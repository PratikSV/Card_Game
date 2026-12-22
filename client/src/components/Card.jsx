import { memo } from 'react';
import { SUIT_LABELS, SUIT_SYMBOLS, isRedSuit } from '../game/constants.js';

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
        className={`${sizeClasses} shrink-0 border-2 border-[#FFC531]/80 bg-gradient-to-br from-[#2D0A4E] via-[#1B1464] to-[#0F766E] shadow-md flex items-center justify-center`}
      >
        <div className="w-3/4 h-3/4 rounded-md border border-[#FFC531]/50 flex items-center justify-center text-[#FFC531] text-xs font-bold">
          M
        </div>
      </div>
    );
  }

  const red = isRedSuit(card.suit);
  const suitColor = red ? 'text-[#D7263D]' : 'text-[#111827]';
  const symbol = SUIT_SYMBOLS[card.suit];
  const label = `${card.rank} of ${SUIT_LABELS[card.suit]}${card.isTen ? ' (Ten / Mendi)' : ''}`;

  const interactiveClasses = playable && !disabled
    ? 'cursor-pointer hover:-translate-y-2 hover:shadow-xl active:scale-95 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#FFC531] ring-1 ring-[#FFC531]/60'
    : 'opacity-70 cursor-default';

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
          <span className="mt-0.5 text-[9px] font-bold uppercase tracking-wider px-1 rounded bg-[#FFC531] text-[#111827]">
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

  const baseClasses = `${sizeClasses} shrink-0 select-none bg-[#FFF8E7] border-2 ${
    highlightTen || card.isTen ? 'border-[#FFC531]' : 'border-amber-200/90'
  } p-1.5 flex flex-col justify-between shadow-md transition-transform duration-150 ${
    animateIn ? 'animate-card-play' : ''
  }`;

  if (onPlay) {
    return (
      <button
        type="button"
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
