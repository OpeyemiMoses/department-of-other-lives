"use client";

import React from "react";

interface StampProps {
  label: string;
  tone?: "crimson" | "gold" | "ink" | "emerald";
  size?: "sm" | "md" | "lg";
  rotate?: number;
  glow?: boolean;
  className?: string;
}

const TONE_MAP = {
  crimson: "border-dool-burgundy text-[#a13230] bg-[#792b29]/10",
  gold: "border-dool-gold text-dool-amber bg-dool-gold/10",
  ink: "border-dool-ink/70 text-dool-ink/80 bg-dool-ink/5",
  emerald: "border-emerald-700/80 text-emerald-400 bg-emerald-950/30",
};

const SIZE_MAP = {
  sm: "px-2 py-0.5 text-[10px] tracking-[0.22em] border",
  md: "px-3.5 py-1 text-xs tracking-[0.28em] border-2",
  lg: "px-5 py-1.5 text-base sm:text-lg tracking-[0.34em] border-[3px]",
};

export function Stamp({
  label,
  tone = "crimson",
  size = "md",
  rotate = -4,
  glow = false,
  className = "",
}: StampProps) {
  return (
    <span
      className={`inline-block font-typewriter uppercase font-bold select-none rounded-[2px] ${TONE_MAP[tone]} ${SIZE_MAP[size]} ${className}`}
      style={{
        transform: `rotate(${rotate}deg)`,
        boxShadow: glow
          ? "0 0 24px rgba(177, 48, 45, 0.72), inset 0 0 12px rgba(177, 48, 45, 0.35)"
          : "inset 0 0 0 1px rgba(255,255,255,0.06)",
      }}
    >
      {label}
    </span>
  );
}
