import React from 'react';

const FLOATING_CARDS = [
  { id: 1, suit: '♠', rank: 'A', top: '12%', left: '6%', size: 92, delay: '0s', duration: '24s', rotate: '-14deg' },
  { id: 2, suit: '♥', rank: '10', top: '65%', left: '10%', size: 84, delay: '-6s', duration: '28s', rotate: '12deg' },
  { id: 3, suit: '♦', rank: 'K', top: '20%', left: '84%', size: 96, delay: '-4s', duration: '26s', rotate: '16deg' },
  { id: 4, suit: '♣', rank: 'Q', top: '68%', left: '86%', size: 88, delay: '-10s', duration: '30s', rotate: '-12deg' },
  { id: 5, suit: '♠', rank: '10', top: '42%', left: '3%', size: 70, delay: '-14s', duration: '32s', rotate: '8deg' },
  { id: 6, suit: '♦', rank: 'A', top: '44%', left: '91%', size: 74, delay: '-18s', duration: '29s', rotate: '-10deg' },
];

const FLOATING_SUITS = [
  { id: 's1', suit: '♠', top: '18%', left: '18%', fontSize: 34, color: 'rgba(212, 175, 55, 0.22)', delay: '0s', duration: '18s' },
  { id: 's2', suit: '♦', top: '82%', left: '22%', fontSize: 28, color: 'rgba(248, 250, 252, 0.14)', delay: '-5s', duration: '22s' },
  { id: 's3', suit: '♥', top: '26%', left: '78%', fontSize: 32, color: 'rgba(212, 175, 55, 0.20)', delay: '-3s', duration: '20s' },
  { id: 's4', suit: '♣', top: '76%', left: '76%', fontSize: 36, color: 'rgba(212, 175, 55, 0.18)', delay: '-9s', duration: '25s' },
  { id: 's5', suit: '♠', top: '52%', left: '15%', fontSize: 24, color: 'rgba(248, 250, 252, 0.12)', delay: '-7s', duration: '23s' },
  { id: 's6', suit: '♦', top: '12%', left: '52%', fontSize: 26, color: 'rgba(212, 175, 55, 0.16)', delay: '-11s', duration: '26s' },
  { id: 's7', suit: '♣', top: '88%', left: '48%', fontSize: 30, color: 'rgba(212, 175, 55, 0.18)', delay: '-13s', duration: '21s' },
  { id: 's8', suit: '♥', top: '58%', left: '82%', fontSize: 26, color: 'rgba(248, 250, 252, 0.13)', delay: '-2s', duration: '19s' },
];

export default function AnimatedCardBackground() {
  return (
    <div className="mendicot-bg-layer" aria-hidden="true">
      {/* Ambient emerald + gold glow behind hero */}
      <div className="mendicot-bg-vignette" />

      {/* Drifting card silhouettes */}
      {FLOATING_CARDS.map((card) => (
        <div
          key={card.id}
          className="mendicot-float-card"
          style={{
            top: card.top,
            left: card.left,
            width: `${card.size}px`,
            height: `${Math.round(card.size * 1.4)}px`,
            '--start-rot': card.rotate,
            animationDelay: card.delay,
            animationDuration: card.duration,
          }}
        >
          <span className="card-corner top">{card.rank} {card.suit}</span>
          <span className="card-center-suit">{card.suit}</span>
          <span className="card-corner bottom">{card.rank} {card.suit}</span>
        </div>
      ))}

      {/* Shimmering suit symbols */}
      {FLOATING_SUITS.map((item) => (
        <span
          key={item.id}
          className="mendicot-float-suit"
          style={{
            top: item.top,
            left: item.left,
            fontSize: `${item.fontSize}px`,
            color: item.color,
            animationDelay: item.delay,
            animationDuration: item.duration,
          }}
        >
          {item.suit}
        </span>
      ))}
    </div>
  );
}
