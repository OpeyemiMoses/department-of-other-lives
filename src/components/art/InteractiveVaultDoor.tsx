"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { KeyRound, Lock, Sparkles, Unlock } from "lucide-react";
import { doolAudio } from "@/lib/audio";

interface InteractiveVaultDoorProps {
  unlockedShards: number;
  requiredShards?: number;
  vaultOpen: boolean;
  onUnlockVault: () => void;
}

const DIAL_VALUES = ["R01", "R08", "R12", "R14", "R18", "R19", "R20"];
// Hidden cipher hinted in Case 001-003 & Global Incidents: R08 - R12 - R19
const SECRET_COMBO = ["R08", "R12", "R19"];

export function InteractiveVaultDoor({
  unlockedShards,
  requiredShards = 5,
  vaultOpen,
  onUnlockVault,
}: InteractiveVaultDoorProps) {
  const [dials, setDials] = useState<[number, number, number]>([0, 0, 0]);
  const [wheelAngle, setWheelAngle] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);

  const spinDial = (idx: 0 | 1 | 2) => {
    if (vaultOpen) return;
    doolAudio.playKeySnap();
    setWheelAngle((a) => a + 36);
    setDials((prev) => {
      const next: [number, number, number] = [...prev] as [number, number, number];
      next[idx] = (next[idx] + 1) % DIAL_VALUES.length;
      return next;
    });
    setFeedback(null);
  };

  const tryOpenVault = () => {
    const combo = dials.map((i) => DIAL_VALUES[i]);
    const comboMatches =
      combo[0] === SECRET_COMBO[0] &&
      combo[1] === SECRET_COMBO[1] &&
      combo[2] === SECRET_COMBO[2];

    if (unlockedShards >= requiredShards || comboMatches) {
      doolAudio.playKeyUnlock();
      setWheelAngle((a) => a + 360);
      setFeedback(
        comboMatches
          ? "CIPHER ACCEPTED (R08 • R12 • R19) — SEAL BROKEN!"
          : "5/5 BRASS KEY SHARDS ENGAGED — VAULT UNSEALED!"
      );
      onUnlockVault();
    } else {
      doolAudio.playPageTurn();
      setWheelAngle((a) => a - 28);
      setFeedback(
        `Bolts locked! Collect ${requiredShards - unlockedShards} more Brass Key Shards (from Rift Scans, Alternate Self Confessions, or Case Verdicts) — OR crack the 3-Reality Anomaly Cipher!`
      );
    }
  };

  return (
    <div className="wood-panel rounded-2xl p-5 flex flex-col items-center justify-between min-h-[520px] relative overflow-hidden">
      <div className="text-center z-10">
        <span className="font-mono text-[10px] tracking-[0.26em] text-[#f4c675] uppercase">
          ANNEX R19 // HIGH-SECURITY MERIDIAN VAULT
        </span>
        <h2 className="font-serif text-2xl font-bold text-[#fff4de] mt-0.5">
          {vaultOpen ? "DOOR TO R20 UNSEALED" : "The Locked Brass Vault"}
        </h2>
      </div>

      {/* RAZOR-SHARP INTERACTIVE VICTORIAN BRASS VAULT DOOR SVG */}
      <div className="relative w-full max-w-[300px] aspect-square my-3">
        <svg viewBox="0 0 320 320" className="w-full h-full drop-shadow-[0_18px_28px_rgba(0,0,0,0.75)]">
          <defs>
            <radialGradient id="vOuter" cx="45%" cy="38%" r="58%">
              <stop offset="0%" stopColor="#6a492a" />
              <stop offset="60%" stopColor="#352113" />
              <stop offset="100%" stopColor="#160c07" />
            </radialGradient>
            <linearGradient id="vBrass" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffeaa8" />
              <stop offset="48%" stopColor="#c78d39" />
              <stop offset="100%" stopColor="#5d3910" />
            </linearGradient>
            <radialGradient id="vPortalGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="35%" stopColor="#ffe591" />
              <stop offset="70%" stopColor="#8447ff" />
              <stop offset="100%" stopColor="#120826" />
            </radialGradient>
          </defs>

          {/* Vault Frame */}
          <circle cx="160" cy="160" r="152" fill="#1d110a" stroke="url(#vBrass)" strokeWidth="8" />

          {/* Glowing R20 Portal revealed behind door when open */}
          {vaultOpen && (
            <motion.circle
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              cx="160"
              cy="160"
              r="134"
              fill="url(#vPortalGlow)"
            />
          )}

          {/* Heavy Vault Door Body (swings aside when opened!) */}
          <motion.g
            animate={vaultOpen ? { x: -110, scaleX: 0.35, opacity: 0.72 } : { x: 0, scaleX: 1, opacity: 1 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: "26px 160px" }}
          >
            <circle cx="160" cy="160" r="138" fill="url(#vOuter)" stroke="url(#vBrass)" strokeWidth="6" />
            <circle cx="160" cy="160" r="118" fill="none" stroke="#d49e4d" strokeWidth="1.5" strokeDasharray="6 6" opacity="0.65" />

            {/* 5 Illuminated Key Shard Lock Stations around perimeter */}
            {[0, 1, 2, 3, 4].map((i) => {
              const deg = -90 + i * 72;
              const rad = (deg * Math.PI) / 180;
              const cx = 160 + Math.cos(rad) * 116;
              const cy = 160 + Math.sin(rad) * 116;
              const lit = i < unlockedShards || vaultOpen;
              return (
                <g key={i}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r="15"
                    fill={lit ? "#ffdf85" : "#24150d"}
                    stroke="url(#vBrass)"
                    strokeWidth="2.5"
                  />
                  <circle cx={cx} cy={cy - 2} r="3.5" fill={lit ? "#5e2b07" : "#6b4c2e"} />
                  <path d={`M${cx - 2.5},${cy + 1} L${cx + 2.5},${cy + 1} L${cx + 3.5},${cy + 8} L${cx - 3.5},${cy + 8} Z`} fill={lit ? "#5e2b07" : "#6b4c2e"} />
                </g>
              );
            })}

            {/* Rotating Central Brass Spoke Wheel */}
            <motion.g
              animate={{ rotate: wheelAngle }}
              transition={{ type: "spring", stiffness: 120, damping: 14 }}
              style={{ transformOrigin: "160px 160px" }}
            >
              {[0, 60, 120, 180, 240, 300].map((a) => (
                <line
                  key={a}
                  x1="160"
                  y1="160"
                  x2={160 + Math.cos((a * Math.PI) / 180) * 76}
                  y2={160 + Math.sin((a * Math.PI) / 180) * 76}
                  stroke="url(#vBrass)"
                  strokeWidth="9"
                  strokeLinecap="round"
                />
              ))}
              <circle cx="160" cy="160" r="76" fill="none" stroke="url(#vBrass)" strokeWidth="11" />
              <circle cx="160" cy="160" r="34" fill="#3a2110" stroke="url(#vBrass)" strokeWidth="5" />
              <text
                x="160"
                y="165"
                textAnchor="middle"
                fill="#ffe5a3"
                fontSize="13"
                fontFamily="Georgia, serif"
                fontWeight="bold"
                letterSpacing="1.5"
              >
                D.O.O.L.
              </text>
            </motion.g>
          </motion.g>
        </svg>
      </div>

      {/* Playable 3-Dial Anomaly Cipher + Shard Progress */}
      <div className="w-full space-y-3 z-10">
        <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-black/45 border border-[#b58443]/40 text-xs">
          <span className="inline-flex items-center gap-1.5 font-mono text-[#f4cf89]">
            <KeyRound className="h-3.5 w-3.5" />
            Brass Key Shards:
          </span>
          <span className="font-mono font-bold text-[#fff1cc]">
            {Math.min(unlockedShards, requiredShards)} / {requiredShards}
          </span>
        </div>

        {!vaultOpen && (
          <div className="p-3 rounded-xl bg-black/50 border border-[#b58443]/45 space-y-2">
            <div className="font-mono text-[10px] tracking-[0.18em] text-[#e5be7a] uppercase text-center">
              OR DIAL THE 3-REALITY ANOMALY CIPHER (HINT: INC-002 + ANNEX)
            </div>
            <div className="grid grid-cols-3 gap-2">
              {([0, 1, 2] as const).map((idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => spinDial(idx)}
                  className="py-2 rounded-lg bg-gradient-to-b from-[#4f301a] to-[#26150b] border-2 border-[#d4a259] font-mono text-sm font-bold text-[#ffe6a8] hover:brightness-110 active:scale-95 transition"
                >
                  {DIAL_VALUES[dials[idx]]}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={tryOpenVault}
              className="gold-bevel-btn w-full py-2.5 rounded-lg font-serif text-sm font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2"
            >
              {unlockedShards >= requiredShards ? (
                <>
                  <Unlock className="h-4 w-4" /> Turn Wheel & Open Vault
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" /> Test Lock / Engage Cipher
                </>
              )}
            </button>
          </div>
        )}

        {vaultOpen && (
          <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-400/50 text-center space-y-1">
            <div className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-emerald-300">
              <Sparkles className="h-4 w-4" /> R20 — THE UNOPENED DOOR REVEALED
            </div>
            <p className="font-serif italic text-xs text-[#efe0c4]">
              All five sealed annex drawers on the right are now unlocked for your inspection.
            </p>
          </div>
        )}

        {feedback && (
          <div className="text-center font-mono text-[11px] text-[#ffe1a6] bg-[#361d12]/85 border border-[#d6a65d]/50 rounded-lg px-3 py-2">
            {feedback}
          </div>
        )}
      </div>
    </div>
  );
}
