"use client";

import React, { useState } from "react";

interface RedactedTextProps {
  text: string;
  revealable?: boolean;
  hint?: string;
  onPaper?: boolean;
}

export function RedactedText({
  text,
  revealable = false,
  hint = "CLEARANCE REQUIRED",
  onPaper = false,
}: RedactedTextProps) {
  const [revealed, setRevealed] = useState(false);

  if (revealable && revealed) {
    return (
      <span
        className={`font-mono text-xs px-1.5 py-0.5 rounded-sm ${
          onPaper
            ? "bg-dool-burgundy/15 text-dool-burgundy border border-dool-burgundy/30"
            : "bg-dool-burgundy/25 text-dool-amber border border-dool-burgundy/50"
        }`}
      >
        {text}
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={() => revealable && setRevealed(true)}
      title={revealable ? "Click to examine under archival lamp" : hint}
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[2px] font-mono text-[11px] tracking-wider transition-all ${
        onPaper
          ? "bg-dool-ink text-dool-ink hover:text-dool-paper/90"
          : "bg-[#090807] text-[#090807] border border-dool-gold/25 hover:text-dool-amber/80"
      } ${revealable ? "cursor-pointer" : "cursor-help"}`}
    >
      <span className="select-none">{revealable ? "[EXAMINE REDACTION]" : "[REDACTED]"}</span>
    </button>
  );
}
