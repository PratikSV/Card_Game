import { memo } from 'react';
import { SUIT_LABELS } from '../game/constants.js';
import { playSound } from '../utils/soundManager.js';

// Realistic Bicycle poker card proportions (2.5" x 3.5" = 1 : 1.4)
const CARD_SIZES = {
  xs: 'w-[28px] h-[39px] rounded-[4px]',
  sm: 'w-[3.6rem] h-[5.04rem] sm:w-[4.25rem] sm:h-[5.95rem] rounded-[6px]',
  md: 'w-[4.55rem] h-[6.37rem] sm:w-[5.25rem] sm:h-[7.35rem] md:w-[5.55rem] md:h-[7.77rem] rounded-[9px]',
  lg: 'w-[5.5rem] h-[7.7rem] sm:w-[6.25rem] sm:h-[8.75rem] rounded-[11px]',
};

const CardBackArtwork = memo(function CardBackArtwork() {
  return (
    <svg
      viewBox="0 0 167 243"
      className="w-full h-full block"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="navyBackGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0f2342" />
          <stop offset="50%" stopColor="#0a162b" />
          <stop offset="100%" stopColor="#132b50" />
        </linearGradient>
        <linearGradient id="goldTrimGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f3d678" />
          <stop offset="50%" stopColor="#c79b30" />
          <stop offset="100%" stopColor="#f5de8a" />
        </linearGradient>
        <pattern
          id="diamondLattice"
          width="14"
          height="14"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M7 0 L14 7 L7 14 L0 7 Z"
            fill="none"
            stroke="#d4af37"
            strokeWidth="0.85"
            strokeOpacity="0.42"
          />
          <circle cx="7" cy="7" r="1.15" fill="#f3d678" fillOpacity="0.45" />
          <circle cx="0" cy="0" r="0.8" fill="#d4af37" fillOpacity="0.3" />
          <circle cx="14" cy="0" r="0.8" fill="#d4af37" fillOpacity="0.3" />
          <circle cx="0" cy="14" r="0.8" fill="#d4af37" fillOpacity="0.3" />
          <circle cx="14" cy="14" r="0.8" fill="#d4af37" fillOpacity="0.3" />
        </pattern>
      </defs>

      {/* Ivory outer card border */}
      <rect x="0" y="0" width="167" height="243" rx="11" ry="11" fill="#f6f1e3" />
      {/* Navy inner body */}
      <rect x="7" y="7" width="153" height="229" rx="7" ry="7" fill="url(#navyBackGrad)" />
      {/* Gold outer frame */}
      <rect
        x="11"
        y="11"
        width="145"
        height="221"
        rx="5"
        ry="5"
        fill="none"
        stroke="url(#goldTrimGrad)"
        strokeWidth="2"
      />
      {/* Lattice pattern fill */}
      <rect x="16" y="16" width="135" height="211" rx="3.5" ry="3.5" fill="url(#diamondLattice)" />
      {/* Fine inner gold border */}
      <rect
        x="16"
        y="16"
        width="135"
        height="211"
        rx="3.5"
        ry="3.5"
        fill="none"
        stroke="#e5c158"
        strokeWidth="1"
        strokeOpacity="0.7"
      />

      {/* Center medallion */}
      <g transform="translate(83.5, 121.5)">
        <ellipse cx="0" cy="0" rx="31" ry="43" fill="#091529" stroke="url(#goldTrimGrad)" strokeWidth="2.2" />
        <ellipse cx="0" cy="0" rx="25" ry="36" fill="none" stroke="#d4af37" strokeWidth="1" strokeDasharray="3 2.5" strokeOpacity="0.75" />
        <polygon points="0,-24 17,0 0,24 -17,0" fill="#102544" stroke="url(#goldTrimGrad)" strokeWidth="1.5" />
        <circle cx="0" cy="0" r="9.5" fill="#0a162b" stroke="#f3d678" strokeWidth="1.2" />
        <path d="M0 -6 L2.4 -1.5 L6.8 0 L2.4 1.5 L0 6 L-2.4 1.5 L-6.8 0 L-2.4 -1.5 Z" fill="#f3d678" />
      </g>
    </svg>
  );
});

const Card = memo(function Card({
  card,
  playable = false,
  disabled = false,
  onPlay,
  size = 'md',
  faceDown = false,
  animateIn = false,
  highlightTen = false,
  animationDelay = 0,
  className = '',
  style = undefined,
}) {
  const sizeClasses = CARD_SIZES[size] || CARD_SIZES.md;

  const combinedStyle = {
    animationDelay: animationDelay ? `${animationDelay}ms` : undefined,
    ...style,
  };

  if (faceDown) {
    return (
      <div
        aria-hidden="true"
        style={combinedStyle}
        className={`
          ${sizeClasses}
          ${animateIn ? 'mendicot-card-enter' : ''}
          casino-card-back
          relative shrink-0 select-none overflow-hidden
          ${className}
        `}
      >
        <CardBackArtwork />
      </div>
    );
  }

  if (!card) {
    return null;
  }

  const label = `${card.rank} of ${SUIT_LABELS[card.suit]}${
    card.isTen ? ' (Ten / Mendi)' : ''
  }`;
  const canPlay = playable && !disabled;
  const imgSrc = `/cards/${card.id}.svg`;

  const baseClasses = `
    ${sizeClasses}
    ${animateIn ? 'mendicot-card-enter' : ''}
    casino-card-face
    relative shrink-0 select-none overflow-hidden p-0 border-0
    ${card.isTen && highlightTen ? 'casino-card-ten-glow' : ''}
    ${className}
  `;

  const interactiveClasses = canPlay
    ? `
      casino-card-playable
      casino-card-legal-glow
      cursor-pointer
      focus-visible:outline-none
      focus-visible:ring-2
      focus-visible:ring-[#f3d678]
    `
    : 'cursor-default';

  const content = (
    <>
      <img
        src={imgSrc}
        alt={label}
        draggable={false}
        loading="eager"
        className="w-full h-full object-fill block pointer-events-none casino-card-svg-img"
      />
      {/* Subtle ivory sheen overlay */}
      <span aria-hidden="true" className="casino-card-sheen" />
      {highlightTen && card.isTen && (
        <span
          aria-hidden="true"
          className="absolute bottom-[3px] left-1/2 -translate-x-1/2 px-1 py-[1px] rounded-[3px] bg-gradient-to-r from-[#d99b26] to-[#f8db7a] text-[#0b1120] text-[7px] sm:text-[8px] font-black tracking-wider uppercase leading-none shadow-md"
        >
          10
        </span>
      )}
    </>
  );

  if (onPlay) {
    return (
      <button
        type="button"
        disabled={!canPlay}
        aria-label={canPlay ? `Play ${label}` : `${label} (not legal this trick)`}
        style={combinedStyle}
        className={`${baseClasses} ${interactiveClasses}`}
        onMouseEnter={() => {
          if (canPlay) {
            playSound('hoverTick');
          }
        }}
        onClick={() => {
          if (canPlay) {
            onPlay(card.id);
          }
        }}
      >
        {content}
      </button>
    );
  }

  return (
    <div aria-label={label} style={combinedStyle} className={baseClasses}>
      {content}
    </div>
  );
});

export default Card;
