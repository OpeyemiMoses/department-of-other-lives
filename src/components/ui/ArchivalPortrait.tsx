"use client";

import React from "react";

interface ArchivalPortraitProps {
  seed: string;
  label: string;
  realityCode?: string;
  accent?: string;
  status?: string;
  className?: string;
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Vintage silver-gelatin archival identity portrait.
 * Deterministic per subject/alternate-self seed + reality lighting tint.
 */
export function ArchivalPortrait({
  seed,
  label,
  realityCode = "R01",
  accent = "#D6A568",
  status,
  className = "",
}: ArchivalPortraitProps) {
  const h = hashSeed(seed + realityCode);
  const lightX = 25 + (h % 50);
  const collarStyle = h % 3;
  const glasses = h % 4 === 0;
  const redactedEye = status === "CLASSIFIED" || status === "MISSING";
  const initials = label
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("");

  return (
    <div
      className={`relative overflow-hidden rounded-sm border border-dool-gold/35 bg-[#19130f] select-none ${className}`}
    >
      <svg
        viewBox="0 0 180 220"
        className="h-full w-full block"
        aria-label={`Archival portrait for ${label}`}
      >
        <defs>
          <radialGradient id={`bg-${h}`} cx={`${lightX}%`} cy="32%" r="78%">
            <stop offset="0%" stopColor={accent} stopOpacity="0.42" />
            <stop offset="55%" stopColor="#2c211a" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#0f0b09" stopOpacity="1" />
          </radialGradient>
          <linearGradient id={`coat-${h}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#261c17" />
            <stop offset="100%" stopColor="#0d0907" />
          </linearGradient>
        </defs>

        {/* Backdrop */}
        <rect width="180" height="220" fill={`url(#bg-${h})`} />

        {/* Subtle height chart archival lines */}
        {[40, 70, 100, 130, 160].map((y) => (
          <line
            key={y}
            x1="0"
            y1={y}
            x2="180"
            y2={y}
            stroke="#E6D7BB"
            strokeOpacity="0.07"
            strokeDasharray="2 4"
          />
        ))}

        {/* Shoulders / coat silhouette */}
        <path
          d="M20 220 C24 166, 52 146, 90 146 C128 146, 156 166, 160 220 Z"
          fill={`url(#coat-${h})`}
        />
        {/* Lapels */}
        {collarStyle === 0 && (
          <path
            d="M68 148 L90 185 L112 148 L102 145 L90 165 L78 145 Z"
            fill="#3b2b22"
            opacity="0.85"
          />
        )}
        {collarStyle === 1 && (
          <path
            d="M72 145 L90 176 L108 145"
            stroke={accent}
            strokeOpacity="0.45"
            strokeWidth="2"
            fill="none"
          />
        )}

        {/* Neck & Head */}
        <rect x="78" y="122" width="24" height="28" rx="8" fill="#443328" />
        <ellipse cx="90" cy="94" rx="31" ry="38" fill="#5b4536" />
        {/* Dramatic noir chiaroscuro shadow across half the face */}
        <path
          d="M90 56 C109 56, 121 73, 121 94 C121 115, 109 132, 90 132 Z"
          fill="#1b130e"
          opacity="0.6"
        />
        {/* Hair / crown contour */}
        <path
          d="M58 90 C58 60, 74 50, 92 50 C112 50, 123 64, 122 92 C117 74, 105 66, 90 66 C74 66, 63 75, 58 90 Z"
          fill="#1a120e"
        />

        {/* Subtle eye shadows or wire spectacles */}
        {glasses && !redactedEye && (
          <g stroke={accent} strokeWidth="1.4" fill="none" opacity="0.8">
            <circle cx="77" cy="95" r="8" />
            <circle cx="103" cy="95" r="8" />
            <line x1="85" y1="95" x2="95" y2="95" />
          </g>
        )}

        {/* Redaction bar for missing/classified selves */}
        {redactedEye && (
          <rect
            x="55"
            y="86"
            width="70"
            height="16"
            fill="#0d0a08"
            transform="rotate(-3 90 94)"
          />
        )}

        {/* Vintage frame & archival plate stamp */}
        <rect
          x="6"
          y="6"
          width="168"
          height="208"
          fill="none"
          stroke="#E6D7BB"
          strokeOpacity="0.16"
          strokeWidth="1"
        />
        <text
          x="14"
          y="24"
          fill={accent}
          fontSize="10"
          fontFamily="monospace"
          letterSpacing="2"
          opacity="0.9"
        >
          {realityCode}
        </text>
        <text
          x="166"
          y="206"
          textAnchor="end"
          fill="#E6D7BB"
          fontSize="9"
          fontFamily="monospace"
          opacity="0.55"
        >
          {initials || "SUB"} // FILE
        </text>
      </svg>

      {/* Subtle vignette & film grain overlay */}
      <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_28px_rgba(0,0,0,0.75)]" />
    </div>
  );
}
