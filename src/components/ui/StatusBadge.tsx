"use client";

import React from "react";

const STYLES: Record<string, string> = {
  ACTIVE: "bg-emerald-950/70 text-emerald-300 border-emerald-700/60",
  ACCESSIBLE: "bg-emerald-950/60 text-emerald-300 border-emerald-700/50",
  RESOLVED: "bg-emerald-950/60 text-emerald-300 border-emerald-700/50",
  VERIFIED: "bg-emerald-950/60 text-emerald-300 border-emerald-700/50",
  CORROBORATED: "bg-emerald-950/60 text-emerald-300 border-emerald-700/50",
  MISSING: "bg-amber-950/70 text-amber-300 border-amber-700/60",
  RESTRICTED: "bg-amber-950/70 text-amber-300 border-amber-700/60",
  INVESTIGATING: "bg-amber-950/60 text-amber-200 border-amber-700/50",
  IN_PROGRESS: "bg-amber-950/60 text-amber-200 border-amber-700/50",
  URGENT: "bg-[#5a1918]/80 text-[#f3b6b3] border-[#a53835]/70",
  CRITICAL: "bg-[#5a1918]/80 text-[#f3b6b3] border-[#a53835]/70",
  ESCALATING: "bg-[#5a1918]/80 text-[#f3b6b3] border-[#a53835]/70",
  DECEASED: "bg-stone-900/90 text-stone-400 border-stone-700/60",
  UNREACHABLE: "bg-indigo-950/70 text-indigo-200 border-indigo-700/50",
  CLASSIFIED: "bg-[#3f1a2c]/80 text-[#eab7ce] border-[#8b3a5f]/60",
  LOCKED: "bg-[#2c1211]/90 text-[#df928f] border-[#792b29]/70",
  "TOP SECRET": "bg-[#5a1918]/85 text-[#f6cbc8] border-[#b23d3a]/70",
};

export function StatusBadge({
  status,
  className = "",
}: {
  status: string;
  className?: string;
}) {
  const key = status.toUpperCase();
  const style =
    STYLES[key] || "bg-dool-mahogany text-dool-paper border-dool-gold/30";

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border font-mono text-[10px] tracking-[0.18em] uppercase ${style} ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-90" />
      {status}
    </span>
  );
}
