"use client";

import React, { useEffect, useState } from "react";
import { ChevronRight, KeyRound, Sparkles, FileText } from "lucide-react";
import {
  WatsonCompanion,
  WatsonMessageItem,
} from "@/components/watson/WatsonCompanion";
import {
  WatsonAnimationState,
  WatsonExpression,
} from "@/components/watson/WatsonCanvas3D";
import { IllustratedPortrait } from "@/components/art/IllustratedPortrait";
import {
  RealityBleedBanner,
  RealityVistaArt,
} from "@/components/art/RealityVistaArt";

export type NavSection =
  | "office"
  | "my-file"
  | "other-lives"
  | "anomaly-lab"
  | "realities"
  | "investigations"
  | "global-incidents"
  | "classified-archives";

interface CaseSummary {
  code: string;
  title: string;
  subjectCase?: { progress: number; status: string } | null;
}

interface OfficeViewProps {
  subject: {
    subjectCode: string;
    displayName: string;
    originRealityCode: string;
    status: string;
    observationStatus: string;
    visitedRealities?: string[];
    discoveries?: Array<{
      id: string;
      title: string;
      detail: string;
      realityCode?: string;
    }>;
  };
  stats: {
    realities: number;
    alternateLives: number;
    activeCases: number;
    globalIncidents: number;
  };
  notifications: Array<{
    id: string;
    category: string;
    title: string;
    body: string;
    linkTarget?: string | null;
    isRead: boolean;
  }>;
  worldEvents: Array<{
    id: string;
    title: string;
    summary: string;
    realityCode?: string | null;
  }>;
  watsonMessages: WatsonMessageItem[];
  watsonExpression: WatsonExpression;
  watsonAnimation: WatsonAnimationState;
  trustScore: number;
  bubbleOpen: boolean;
  setBubbleOpen: (v: boolean) => void;
  watsonSending: boolean;
  onSendWatson: (msg: string) => void;
  onNavigate: (section: NavSection, focusTitle?: string) => void;
  onLaunchPortal: (realityCode: string) => void;
  onMarkNotificationsRead: () => void;
  shardCount?: number;
  vaultOpen?: boolean;
}

const REALITY_NAMES: Record<string, string> = {
  R01: "The Original",
  R02: "The Unchosen",
  R03: "The Forgotten",
  R08: "The Empty Earth",
  R09: "The Perfect Life",
  R12: "The Missing",
  R14: "The Borrowed",
};

export function OfficeView({
  subject,
  stats,
  watsonMessages,
  watsonExpression,
  watsonAnimation,
  trustScore,
  bubbleOpen,
  setBubbleOpen,
  watsonSending,
  onSendWatson,
  onNavigate,
  onLaunchPortal,
  shardCount = 0,
  vaultOpen = false,
}: OfficeViewProps) {
  const [cases, setCases] = useState<CaseSummary[]>([]);

  useEffect(() => {
    fetch("/api/investigations")
      .then((r) => r.json())
      .then((d) => {
        if (d.cases) setCases(d.cases);
      })
      .catch(() => {});
  }, []);

  const visited = Array.isArray(subject.visitedRealities)
    ? subject.visitedRealities
    : ["R01"];
  const showcaseRealities = Array.from(
    new Set([...visited, "R01", "R09", "R14"])
  ).slice(0, 3);

  const discoveries = Array.isArray(subject.discoveries)
    ? subject.discoveries
    : [];

  return (
    /* EXACT IMAGE 3 DESK COMPOSITION: Watson on Left + Physical Parchment Clipboards on Right! */
    <div className="grid grid-cols-1 xl:grid-cols-[310px_1fr] gap-5 items-stretch pb-8">
      {/* LEFT COLUMN: WATSON SPEECH BUBBLE + PIXAR WATSON PERCHED ON RED CLASSIFIED BOOK */}
      <WatsonCompanion
        mode="hero"
        messages={watsonMessages}
        expression={watsonExpression}
        animationState={watsonAnimation}
        trustScore={trustScore}
        bubbleOpen={bubbleOpen}
        setBubbleOpen={setBubbleOpen}
        sending={watsonSending}
        onSendMessage={onSendWatson}
      />

      {/* RIGHT COLUMN: EXACT IMAGE 3 CLIPBOARD GRID + LIVE QUEST TRACKER */}
      <div className="space-y-5">
        {/* PLAYABLE MASTER GOAL BANNER: Gives immediate game hook & stakes! */}
        <div className="wood-panel rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="h-9 w-9 rounded-[2px] bg-gradient-to-b from-[#f5cf82] to-[#9b6b28] border border-[#ffe8ad] flex items-center justify-center text-[#23140b] shadow">
              <KeyRound className="h-4 w-4" />
            </span>
            <div>
              <div className="font-mono text-[10px] tracking-[0.2em] text-[#f5cf87] uppercase">
                {vaultOpen
                  ? "ANNEX R19 VAULT UNSEALED: R20 ACCESS GRANTED"
                  : `ACTIVE MISSION • COLLECT ${Math.max(0, 5 - shardCount)} MORE KEY SHARDS TO OPEN THE BRASS VAULT`}
              </div>
              <div className="font-serif text-sm text-[#fff3da]">
                Crack Alternate Self secrets, decode hidden Reality Rifts, or seal Case Verdicts to earn Brass Key Shards.
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {[0, 1, 2, 3, 4].map((i) => (
              <span
                key={i}
                className={`h-6 w-6 rounded-[2px] border flex items-center justify-center text-[11px] font-bold transition-all ${
                  i < shardCount || vaultOpen
                    ? "bg-[#f4c668] border-[#fff0be] text-[#281508] shadow-[0_0_10px_rgba(244,198,104,0.55)]"
                    : "bg-black/45 border-[#a87b42]/50 text-[#7d5e3a]"
                }`}
              >
                {i < shardCount || vaultOpen ? "K" : i + 1}
              </span>
            ))}
            <button
              type="button"
              onClick={() =>
                onNavigate(
                  vaultOpen || shardCount >= 5 ? "classified-archives" : "other-lives"
                )
              }
              className="gold-bevel-btn ml-1 px-3.5 py-1.5 rounded font-serif text-xs font-bold"
            >
              {vaultOpen || shardCount >= 5 ? "Open Vault →" : "Interrogate Selves →"}
            </button>
            <button
              type="button"
              onClick={() =>
                onNavigate("anomaly-lab", "Opening the Thanksgiving Dinner Table...")
              }
              className="px-3.5 py-1.5 rounded bg-[#2a1c13] hover:bg-[#3a2619] border border-[#c59b57]/55 font-serif text-xs font-semibold text-[#f5e5c7] transition-colors cursor-pointer"
            >
              Dinner Table
            </button>
          </div>
        </div>

        {/* TOP ROW: SUBJECT DOSSIER CLIPBOARD + ACTIVE INVESTIGATIONS CLIPBOARD */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* SUBJECT DOSSIER CLIPBOARD (Exact Image 3 Center-Top!) */}
          <button
            type="button"
            onClick={() => onNavigate("my-file", "Opening Full Subject Dossier...")}
            className="group relative text-left parchment-clipboard rounded-lg p-5 pt-7 hover:brightness-[1.03] transition-all"
          >
            {/* Brass Clipboard Clip */}
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 h-6 w-20 rounded-t-md bg-gradient-to-b from-[#ecc277] to-[#8f6327] border border-[#533410] shadow flex items-center justify-center">
              <span className="h-1.5 w-10 rounded-full bg-[#3f250b]/60" />
            </div>

            <div className="flex items-start gap-4">
              {/* Paperclipped Razor-Sharp Illustrated Portrait */}
              <div className="relative w-24 sm:w-28 aspect-[4/5] shrink-0 p-1 bg-[#faf2e1] shadow-md -rotate-2 border border-[#7c5834]/40">
                <IllustratedPortrait
                  variant="subject"
                  name={subject.displayName}
                  realityCode={subject.originRealityCode}
                  className="h-full w-full"
                />
              </div>

              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="font-serif text-lg sm:text-xl font-bold tracking-wider text-[#26190f] border-b border-[#7a5430]/35 pb-1">
                  SUBJECT DOSSIER
                </div>
                <div className="text-xs sm:text-sm text-[#2e1e12]">
                  <span className="text-[#694a2d]">Subject: </span>
                  <strong className="font-serif text-base">
                    {subject.displayName}
                  </strong>
                </div>
                <div className="text-xs text-[#2e1e12] font-mono">
                  <span className="text-[#694a2d] font-sans">ID: </span>
                  <strong>{subject.subjectCode}</strong>
                </div>
                <div className="text-xs text-[#2e1e12]">
                  <span className="text-[#694a2d]">Origin: </span>
                  <strong>{subject.originRealityCode}: The Original</strong>
                </div>
                <div className="flex items-center gap-2 pt-0.5">
                  <span className="text-xs text-[#694a2d]">Status:</span>
                  <span className="px-2 py-0.5 rounded-sm border-2 border-emerald-700 text-emerald-800 font-typewriter text-[11px] font-bold tracking-widest -rotate-2 bg-emerald-100/50">
                    {subject.status}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-[#7a5430]/30 grid grid-cols-2 gap-y-1.5 text-xs text-[#2e1e12]">
              <div>
                <span className="text-[#694a2d]">Alternate Existences:</span>{" "}
                <strong className="font-mono text-sm">
                  0{stats.alternateLives}
                </strong>
              </div>
              <div>
                <span className="text-[#694a2d]">Observation:</span>{" "}
                <strong className="text-[#1f5675] font-mono">
                  {subject.observationStatus}
                </strong>
              </div>
              <div className="col-span-2 flex items-center justify-between pt-1">
                <span>
                  <span className="text-[#694a2d]">Assigned Companion:</span>{" "}
                  <strong>WATSON</strong>
                </span>
                <span className="font-mono text-[10px] text-dool-burgundy group-hover:underline">
                  OPEN FULL FILE →
                </span>
              </div>
            </div>
          </button>

          {/* ACTIVE INVESTIGATIONS CLIPBOARD (Exact Image 3 Top-Right!) */}
          <div className="relative parchment-clipboard rounded-lg p-5 pt-7">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 h-6 w-20 rounded-t-md bg-gradient-to-b from-[#ecc277] to-[#8f6327] border border-[#533410] shadow flex items-center justify-center">
              <span className="h-1.5 w-10 rounded-full bg-[#3f250b]/60" />
            </div>

            <div className="flex items-center justify-between border-b border-[#7a5430]/35 pb-1.5 mb-3">
              <div className="font-serif text-xl font-bold text-[#26190f]">
                Active Investigations
              </div>
              <button
                type="button"
                onClick={() =>
                  onNavigate("investigations", "Opening All Investigations...")
                }
                className="font-mono text-[10px] font-bold text-dool-burgundy hover:underline"
              >
                ALL {cases.length > 0 ? cases.length : 3} →
              </button>
            </div>

            <div className="space-y-2.5">
              {(cases.length > 0
                ? cases.slice(0, 3)
                : [
                    { code: "CASE-001", title: "The Man Who Didn't Die", subjectCase: { progress: 15, status: "ACTIVE" } },
                    { code: "CASE-002", title: "The Missing Version", subjectCase: { progress: 10, status: "ACTIVE" } },
                    { code: "CASE-003", title: "The File That Arrived Before You", subjectCase: { progress: 10, status: "ACTIVE" } },
                  ]
              ).map((c, idx) => {
                const pct = c.subjectCase?.progress ?? 15;
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() =>
                      onNavigate("investigations", `Opening ${c.code}...`)
                    }
                    className="w-full flex items-center gap-3 p-2 rounded bg-[#e2cda6]/75 hover:bg-[#d8be8f] border border-[#8e6638]/40 text-left transition-colors group"
                  >
                    <div className="relative h-11 w-11 shrink-0 rounded-sm overflow-hidden border border-[#6b4728]/50 bg-[#231914]">
                      <IllustratedPortrait
                        variant={
                          idx === 0
                            ? "witness-0"
                            : idx === 1
                              ? "alt-2"
                              : "alt-4"
                        }
                        className="h-full w-full"
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="font-serif text-sm font-bold text-[#22160d] truncate">
                        {c.code.replace("-", " ")}: {c.title}
                      </div>
                      <div className="mt-1 flex items-center gap-2">
                        <div className="flex-1 h-2 rounded-full bg-[#b99e75] overflow-hidden border border-[#7a5430]/40">
                          <div
                            className="h-full bg-gradient-to-r from-[#792b29] to-[#b57435]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="font-mono text-[10px] text-[#5c3e24] font-bold">
                          {pct}%
                        </span>
                      </div>
                    </div>

                    <span className="h-6 w-6 rounded-full bg-[#7a5430]/20 group-hover:bg-[#7a5430] group-hover:text-white flex items-center justify-center text-[#5c3e24] transition-colors">
                      <ChevronRight className="h-3.5 w-3.5" />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* BOTTOM ROW: EXACT 3 BRASS-CORNERED PARCHMENT PANELS FROM IMAGE 3! */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* 1. RECENT DISCOVERIES */}
          <div className="parchment-clipboard rounded-lg p-4 space-y-2.5">
            <div className="font-serif text-lg font-bold text-[#26190f] border-b border-[#7a5430]/35 pb-1">
              Recent Discoveries
            </div>
            <div className="space-y-2">
              {[
                discoveries[0] || {
                  id: "d1",
                  title: "Matching memory fragment in R03.",
                  realityCode: "R03",
                },
                discoveries[1] || {
                  id: "d2",
                  title: "Key symbol across three realities.",
                  realityCode: "R19",
                },
                {
                  id: "d3",
                  title: "Your alternate self in R02 left a message...",
                  realityCode: "R02",
                },
              ].map((d, i) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() =>
                    i === 2
                      ? onNavigate("other-lives")
                      : onNavigate("investigations")
                  }
                  className="w-full flex items-center gap-2.5 p-2 rounded bg-[#e2cda6]/75 hover:bg-[#d8be8f] border border-[#8e6638]/35 text-left transition-colors"
                >
                  <span className="h-7 w-7 rounded bg-[#2c1b12] text-[#f2c472] flex items-center justify-center shrink-0">
                    {i === 0 ? (
                      <Sparkles className="h-3.5 w-3.5" />
                    ) : i === 1 ? (
                      <KeyRound className="h-3.5 w-3.5" />
                    ) : (
                      <FileText className="h-3.5 w-3.5" />
                    )}
                  </span>
                  <span className="text-xs font-serif font-semibold text-[#22160d] line-clamp-2 flex-1">
                    {d.title}
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-[#6b4728] shrink-0" />
                </button>
              ))}
            </div>
          </div>

          {/* 2. INCIDENT UPDATES (Burgundy Banner + Purple Reality Bleed Art!) */}
          <button
            type="button"
            onClick={() => onNavigate("global-incidents", "Opening Global Incidents Timeline...")}
            className="group text-left parchment-clipboard rounded-lg overflow-hidden flex flex-col justify-between hover:brightness-[1.03] transition-all"
          >
            <div className="bg-gradient-to-r from-[#7e2220] to-[#9b2c29] px-4 py-2 flex items-center justify-between text-[#fff4de]">
              <span className="font-serif text-base font-bold tracking-wide">
                ⚠ Incident Updates
              </span>
              <span className="h-5 w-5 rounded-full bg-white text-[#9b2c29] font-mono text-xs font-bold flex items-center justify-center">
                !
              </span>
            </div>

            <div className="p-3.5 flex-1 flex flex-col justify-between">
              <div className="rounded overflow-hidden border border-[#6b4728]/50 shadow-inner">
                <RealityBleedBanner className="w-full h-24 group-hover:scale-105 transition-transform duration-500" />
              </div>
              <div className="mt-2.5">
                <div className="font-serif text-base font-bold text-[#22160d]">
                  Reality Drift, R08 &amp; R12
                </div>
                <p className="text-xs text-[#543a24] leading-snug mt-0.5">
                  Increased instability detected across {stats.globalIncidents} shared incidents. Multiple timelines showing overlap.
                </p>
              </div>
            </div>
          </button>

          {/* 3. RECENTLY VISITED REALITIES (3 Illustrated Portal Postcards!) */}
          <div className="parchment-clipboard rounded-lg p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between border-b border-[#7a5430]/35 pb-1 mb-2.5">
              <span className="font-serif text-lg font-bold text-[#26190f]">
                Recently Visited
              </span>
              <button
                type="button"
                onClick={() => onNavigate("realities")}
                className="font-mono text-[10px] font-bold text-dool-burgundy hover:underline"
              >
                ALL 20 →
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 flex-1">
              {showcaseRealities.map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onLaunchPortal(code)}
                  className="group flex flex-col rounded overflow-hidden border border-[#7a5430]/50 bg-[#f6ebd4] shadow-sm hover:-translate-y-0.5 transition-all"
                >
                  <RealityVistaArt
                    realityCode={code}
                    className="w-full h-24 group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="p-1 text-center">
                    <div className="font-mono text-[10px] font-bold text-dool-burgundy">
                      {code}
                    </div>
                    <div className="font-serif text-[10px] font-semibold text-[#22160d] truncate">
                      {REALITY_NAMES[code] || "Reality"}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
