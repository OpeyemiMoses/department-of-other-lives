"use client";

import React from "react";

interface DoolEmblemProps {
  className?: string;
  size?: number;
  glow?: boolean;
}

/**
 * Original D.O.O.L. Meridian & Archival Eye insignia.
 * 20 outer degree ticks represent the 20 canonical realities (R01 - R20).
 */
export function DoolEmblem({
  className = "",
  size = 56,
  glow = false,
}: DoolEmblemProps) {
  const ticks = Array.from({ length: 20 }, (_, i) => i * 18);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      aria-label="Department of Other Lives Insignia"
      className={className}
      style={
        glow
          ? { filter: "drop-shadow(0 0 10px rgba(214, 165, 104, 0.45))" }
          : undefined
      }
    >
      {/* Outer meridian bezel */}
      <circle
        cx="60"
        cy="60"
        r="54"
        stroke="#B28A55"
        strokeWidth="1.2"
        strokeOpacity="0.7"
      />
      <circle
        cx="60"
        cy="60"
        r="46"
        stroke="#B28A55"
        strokeWidth="0.8"
        strokeDasharray="3 3"
        strokeOpacity="0.45"
      />

      {/* 20 reality meridian ticks */}
      {ticks.map((deg) => (
        <line
          key={deg}
          x1="60"
          y1="6"
          x2="60"
          y2={deg % 90 === 0 ? "15" : "11"}
          stroke="#D6A568"
          strokeWidth={deg % 90 === 0 ? "1.6" : "0.9"}
          strokeOpacity={deg % 90 === 0 ? "0.95" : "0.55"}
          transform={`rotate(${deg} 60 60)`}
        />
      ))}

      {/* Fractured meridian compass arcs */}
      <path
        d="M22 60 C34 38, 86 38, 98 60 C86 82, 34 82, 22 60 Z"
        stroke="#D6A568"
        strokeWidth="1.6"
        fill="rgba(121, 43, 41, 0.14)"
      />
      <path
        d="M32 60 C42 45, 78 45, 88 60 C78 75, 42 75, 32 60 Z"
        stroke="#B28A55"
        strokeWidth="0.9"
        strokeOpacity="0.6"
      />

      {/* Split-reality iris & keyhole pupil */}
      <circle cx="60" cy="60" r="13" stroke="#D6A568" strokeWidth="1.4" />
      <circle cx="60" cy="57" r="4.3" fill="#D6A568" />
      <path d="M57.6 60 L62.4 60 L63.8 68.5 L56.2 68.5 Z" fill="#D6A568" />

      {/* Cardinal compass needles */}
      <path d="M60 19 L62.5 31 L60 28 L57.5 31 Z" fill="#D6A568" />
      <path d="M60 101 L62.5 89 L60 92 L57.5 89 Z" fill="#B28A55" />
    </svg>
  );
}
