'use client';

import React, { useEffect, useState } from 'react';

interface ConfettiPiece {
  id: number;
  hue: number;
  left: number;
  delay: number;
  size: number;
}

/**
 * Gentle falling confetti behind a page. Purely decorative: hidden from
 * screen readers, and not rendered at all for people who have asked
 * their device to reduce motion.
 */
export default function ConfettiBackground() {
  const [confetti, setConfetti] = useState<ConfettiPiece[]>([]);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const count = window.innerWidth > 768 ? 36 : 16;

    // Purples and pinks, to stay inside the brand palette.
    const pieces = Array.from({ length: count }, (_, i) => ({
      id: i,
      hue: 255 + Math.floor(Math.random() * 85),
      left: Math.random() * 100,
      delay: Math.random() * 7,
      size: 6 + Math.random() * 6,
    }));

    setConfetti(pieces);
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
      {confetti.map((piece) => (
        <div
          key={piece.id}
          className="bd-confetti-piece"
          style={{
            left: `${piece.left}%`,
            animationDelay: `${piece.delay}s`,
            width: `${piece.size}px`,
            height: `${piece.size}px`,
            backgroundColor: `hsl(${piece.hue}, 80%, 72%)`,
          }}
        />
      ))}
    </div>
  );
}
