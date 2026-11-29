"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  CheckCheck,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  FolderOpen,
  Globe,
  Home,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  Radio,
  Search,
  Send,
  Settings,
  ShieldAlert,
  Users,
  UtensilsCrossed,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { DoolEmblem } from "@/components/ui/DoolEmblem";
import { SettingsModal } from "@/components/ui/SettingsModal";
import { NavSection } from "./OfficeView";
import { doolAudio } from "@/lib/audio";

export interface InboxMessageItem {
  id: string;
  category: string;
  title: string;
  body: string;
  linkTarget?: string | null;
  isRead: boolean;
  createdAt?: string;
}

interface DepartmentShellProps {
  activeSection: NavSection;
  activeSubTab?: string;
  onSelectSection: (section: NavSection, transitionLabel?: string) => void;
  onOpenDinnerTable?: () => void;
  subjectCode: string;
  subjectName: string;
  unreadCount: number;
  notifications?: InboxMessageItem[];
  onMarkOneRead?: (id: string) => void;
  onMarkAllRead?: () => void;
  onSendInboxReply?: (text: string) => void;
  suspicionHeat?: number;
  onOpenCoverUp?: () => void;
  clock?: {
    cycleNumber: number;
    eraLabel: string;
    anomalyIndex: number;
  } | null;
  sprite?: {
    reachable: boolean;
    runtime: string;
    connectorConfigured: boolean;
  } | null;
  muted: boolean;
  onToggleMute: () => void;
  onLogout: () => void;
  shardCount?: number;
  vaultOpen?: boolean;
  bleedLevel?: number;
  reversePruneActive?: boolean;
  children: React.ReactNode;
}

type BoardCardId =
  | "office"
  | "my-file"
  | "other-lives"
  | "dinner-table"
  | "realities"
  | "investigations"
  | "cover-up"
  | "global-incidents"
  | "classified-archives";

interface BoardCardDef {
  id: BoardCardId;
  section: NavSection;
  label: string;
  sublabel: string;
  code: string;
  icon: React.ComponentType<{ className?: string }>;
  tilt: string;
  transition: string;
  alert?: boolean;
}

const GASLIGHT_LABELS: Partial<Record<BoardCardId, string>> = {
  office: "Annex R19",
  "my-file": "Your Alibi",
  "other-lives": "The Better Versions",
  "dinner-table": "Pull Up a Chair",
  realities: "Pruned Branches",
  "classified-archives": "Do Not Look Inside",
};

const LEFT_CARDS: BoardCardDef[] = [
  {
    id: "my-file",
    section: "my-file",
    label: "My File",
    sublabel: "Subject Dossier",
    code: "FILE-01",
    icon: FolderOpen,
    tilt: "-rotate-[1.4deg]",
    transition: "Unsealing Subject Dossier...",
  },
  {
    id: "other-lives",
    section: "other-lives",
    label: "Other Lives",
    sublabel: "Alternate Selves",
    code: "ALT-05",
    icon: Users,
    tilt: "rotate-[1.1deg]",
    transition: "Opening Your Alternate Lives...",
  },
  {
    id: "dinner-table",
    section: "anomaly-lab",
    label: "Dinner Table",
    sublabel: "Gathering Room",
    code: "TBL-99",
    icon: UtensilsCrossed,
    tilt: "rotate-[1.3deg]",
    transition: "Opening the Gathering Room...",
  },
  {
    id: "realities",
    section: "realities",
    label: "Realities",
    sublabel: "20 Timelines",
    code: "R01-R20",
    icon: Globe,
    tilt: "-rotate-[1.1deg]",
    transition: "Aligning Twenty-Reality Portal Wheel...",
  },
];

const CENTER_CARD: BoardCardDef = {
  id: "office",
  section: "office",
  label: "Office",
  sublabel: "Main Desk Hub",
  code: "HUB-00",
  icon: Home,
  tilt: "rotate-0",
  transition: "Returning to Main Office Desk...",
};

const RIGHT_CARDS: BoardCardDef[] = [
  {
    id: "investigations",
    section: "investigations",
    label: "Investigations",
    sublabel: "Active Cases",
    code: "CASE-06",
    icon: Search,
    tilt: "-rotate-[1.1deg]",
    transition: "Illuminating Detective Evidence Board...",
  },
  {
    id: "cover-up",
    section: "anomaly-lab",
    label: "Cover-Up & Rifts",
    sublabel: "Bury Evidence",
    code: "IA-HEAT",
    icon: ShieldAlert,
    tilt: "rotate-[1.4deg]",
    transition: "Opening Cover-Up & Rifts Desk...",
  },
  {
    id: "global-incidents",
    section: "global-incidents",
    label: "Global Incidents",
    sublabel: "Shared Wire",
    code: "WIRE-12",
    icon: Radio,
    tilt: "rotate-[1deg]",
    alert: true,
    transition: "Connecting to Shared Multiverse Timeline...",
  },
  {
    id: "classified-archives",
    section: "classified-archives",
    label: "Classified Archives",
    sublabel: "Brass Vault",
    code: "ANNEX-19",
    icon: Lock,
    tilt: "-rotate-[1.3deg]",
    transition: "Approaching Restricted Brass Vault...",
  },
];

const ALL_CARDS: BoardCardDef[] = [...LEFT_CARDS, CENTER_CARD, ...RIGHT_CARDS];

interface StringLine {
  id: string;
  cardId: BoardCardId;
  d: string;
  secondary?: boolean;
}

export function DepartmentShell({
  activeSection,
  activeSubTab,
  onSelectSection,
  onOpenDinnerTable,
  subjectCode,
  unreadCount,
  notifications = [],
  onMarkOneRead,
  onMarkAllRead,
  onSendInboxReply,
  suspicionHeat = 0,
  onOpenCoverUp,
  clock,
  sprite,
  muted,
  onToggleMute,
  onLogout,
  shardCount = 0,
  vaultOpen = false,
  bleedLevel = 1,
  reversePruneActive = false,
  children,
}: DepartmentShellProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [inboxOpen, setInboxOpen] = useState(false);
  const [replyDraft, setReplyDraft] = useState("");
  const [glitchedCard, setGlitchedCard] = useState<BoardCardId | null>(null);
  const [hoveredCard, setHoveredCard] = useState<BoardCardId | null>(null);
  const [boardCollapsed, setBoardCollapsed] = useState(false);

  const boardRef = useRef<HTMLDivElement | null>(null);
  const pinRefs = useRef<Partial<Record<BoardCardId, HTMLSpanElement | null>>>({});
  const [strings, setStrings] = useState<StringLine[]>([]);
  const [boardDims, setBoardDims] = useState({ w: 0, h: 0 });

  const activeCardId: BoardCardId =
    activeSection === "anomaly-lab"
      ? activeSubTab === "rifts"
        ? "cover-up"
        : "dinner-table"
      : (activeSection as BoardCardId);

  const handleCardClick = (card: BoardCardDef) => {
    doolAudio.playKeySnap();
    if (card.id === "cover-up") {
      onOpenCoverUp?.();
      return;
    }
    if (card.id === "dinner-table" && onOpenDinnerTable) {
      onOpenDinnerTable();
      return;
    }
    onSelectSection(card.section, card.transition);
  };

  // Subtle Fourth-Wall UI Gaslighting on one pinned card at a time
  useEffect(() => {
    if (bleedLevel <= 0) {
      setGlitchedCard(null);
      return;
    }
    const keys = Object.keys(GASLIGHT_LABELS) as BoardCardId[];
    const intervalMs = bleedLevel >= 2 ? 10_000 : 26_000;
    const timer = window.setInterval(() => {
      const target = keys[Math.floor(Math.random() * keys.length)];
      setGlitchedCard(target);
      window.setTimeout(() => setGlitchedCard(null), 1900);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [bleedLevel]);

  // Measure EXACT pixel coordinates of every pushpin so every red string connects pin-to-pin cleanly!
  const recomputeStrings = useCallback(() => {
    const board = boardRef.current;
    const officePin = pinRefs.current["office"];
    if (!board || !officePin) {
      setStrings([]);
      return;
    }
    const boardRect = board.getBoundingClientRect();
    if (boardRect.width === 0 || boardRect.height === 0) return;

    const getCenter = (el: HTMLElement) => {
      const r = el.getBoundingClientRect();
      return {
        x: r.left - boardRect.left + r.width / 2,
        y: r.top - boardRect.top + r.height / 2,
      };
    };

    const hub = getCenter(officePin);
    const lines: StringLine[] = [];

    const makeCurve = (
      a: { x: number; y: number },
      b: { x: number; y: number },
      sag = 14
    ) => {
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2 + sag;
      return `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
    };

    for (const card of [...LEFT_CARDS, ...RIGHT_CARDS]) {
      const pinEl = pinRefs.current[card.id];
      if (!pinEl) continue;
      const pt = getCenter(pinEl);
      const dist = Math.hypot(pt.x - hub.x, pt.y - hub.y);
      const sag = Math.min(24, Math.max(8, dist * 0.055));
      lines.push({
        id: `hub-${card.id}`,
        cardId: card.id,
        d: makeCurve(hub, pt, sag),
      });
    }

    // Subtle secondary detective cross-threads tying related evidence pins together
    const crossPairs: Array<[BoardCardId, BoardCardId]> = [
      ["my-file", "other-lives"],
      ["other-lives", "dinner-table"],
      ["dinner-table", "realities"],
      ["investigations", "cover-up"],
      ["cover-up", "classified-archives"],
      ["investigations", "global-incidents"],
    ];
    for (const [aId, bId] of crossPairs) {
      const aEl = pinRefs.current[aId];
      const bEl = pinRefs.current[bId];
      if (!aEl || !bEl) continue;
      lines.push({
        id: `cross-${aId}-${bId}`,
        cardId: aId,
        d: makeCurve(getCenter(aEl), getCenter(bEl), 8),
        secondary: true,
      });
    }

    setBoardDims({ w: boardRect.width, h: boardRect.height });
    setStrings(lines);
  }, []);

  useLayoutEffect(() => {
    if (boardCollapsed) return;
    recomputeStrings();
    const raf = window.requestAnimationFrame(recomputeStrings);
    const board = boardRef.current;
    if (!board || typeof ResizeObserver === "undefined") {
      return () => window.cancelAnimationFrame(raf);
    }
    const ro = new ResizeObserver(() => recomputeStrings());
    ro.observe(board);
    window.addEventListener("resize", recomputeStrings);
    return () => {
      window.cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("resize", recomputeStrings);
    };
  }, [boardCollapsed, recomputeStrings, activeSection, activeSubTab, suspicionHeat]);

  const openLinkedRoom = (target?: string | null) => {
    setInboxOpen(false);
    if (!target) return;
    if (target === "cover-up") {
      onOpenCoverUp?.();
      return;
    }
    if (
      target === "office" ||
      target === "my-file" ||
      target === "other-lives" ||
      target === "anomaly-lab" ||
      target === "realities" ||
      target === "investigations" ||
      target === "global-incidents" ||
      target === "classified-archives"
    ) {
      onSelectSection(target);
      return;
    }
    if (target.startsWith("CASE-")) {
      onSelectSection("investigations", `Opening ${target}...`);
    } else if (/^R\d+/i.test(target)) {
      onSelectSection("realities", `Opening Reality ${target}...`);
    } else {
      onOpenDinnerTable ? onOpenDinnerTable() : onSelectSection("anomaly-lab");
    }
  };

  const renderPinnedCard = (card: BoardCardDef, isCenter = false) => {
    const Icon = card.icon;
    const isActive = activeCardId === card.id;
    const isGlitched = glitchedCard === card.id && Boolean(GASLIGHT_LABELS[card.id]);
    const showHeatStamp = card.id === "cover-up" && suspicionHeat > 0;

    return (
      <button
        key={card.id}
        type="button"
        onClick={() => handleCardClick(card)}
        onMouseEnter={() => setHoveredCard(card.id)}
        onMouseLeave={() => setHoveredCard(null)}
        className={`group relative text-left transition-all duration-200 cursor-pointer select-none ${card.tilt} hover:rotate-0 hover:-translate-y-0.5 ${
          isCenter
            ? isActive
              ? "bg-gradient-to-b from-[#f6e8cc] to-[#e6cfa3] border-2 border-[#8c1d18] text-[#21140b] shadow-[0_12px_26px_rgba(0,0,0,0.75)] px-5 py-4"
              : "bg-gradient-to-b from-[#efe0c1] to-[#dcc295] border-2 border-[#754f2b] text-[#26180d] shadow-[0_10px_22px_rgba(0,0,0,0.68)] hover:border-[#8c1d18] px-5 py-4"
            : isActive
              ? "bg-gradient-to-b from-[#f4e6c9] to-[#e4cca1] border-2 border-[#94211c] text-[#21140b] shadow-[0_8px_18px_rgba(0,0,0,0.65)] px-3.5 py-2.5"
              : "bg-gradient-to-b from-[#2b1d14] to-[#1d130d] border border-[#9e7745]/55 text-[#f0dec0] shadow-[0_6px_14px_rgba(0,0,0,0.58)] hover:border-[#d6a75c] hover:bg-[#352318] px-3.5 py-2.5"
        } rounded-[2px]`}
      >
        {/* Top Crimson Pushpin (Exact Anchor Point For SVG Red Strings!) */}
        <span
          ref={(el) => {
            pinRefs.current[card.id] = el;
          }}
          aria-hidden="true"
          className={`absolute left-1/2 -translate-x-1/2 z-30 flex items-center justify-center rounded-full shadow-[0_2px_5px_rgba(0,0,0,0.85)] ${
            isCenter
              ? "-top-2.5 h-5 w-5 bg-gradient-to-br from-[#d93830] via-[#9e1d18] to-[#4f0b09] border border-[#f5c79e]/70"
              : isActive
                ? "-top-2 h-4 w-4 bg-gradient-to-br from-[#de3e36] via-[#a3201b] to-[#560c0a] border border-[#f5c79e]/60"
                : "-top-2 h-3.5 w-3.5 bg-gradient-to-br from-[#b82d27] via-[#7c1814] to-[#3f0908] border border-[#cfa064]/50 group-hover:from-[#df3e36]"
          }`}
        >
          <span className="h-1 w-1 rounded-full bg-[#ffdcd4]/75 -translate-x-[1px] -translate-y-[1px]" />
        </span>

        {/* Subtle Masked Tape Corners on Center Card */}
        {isCenter && (
          <>
            <span className="pointer-events-none absolute -top-1 left-2 w-6 h-2 bg-[#d7c097]/75 -rotate-12 border border-[#7c5d37]/30" />
            <span className="pointer-events-none absolute -top-1 right-2 w-6 h-2 bg-[#d7c097]/75 rotate-12 border border-[#7c5d37]/30" />
          </>
        )}

        <div className="flex items-start justify-between gap-2 mt-0.5">
          <div className="flex items-center gap-2 min-w-0">
            <Icon
              className={`shrink-0 ${isCenter ? "h-4 w-4" : "h-3.5 w-3.5"} ${
                isCenter || isActive ? "text-[#7e1f1b]" : "text-[#d5a862]"
              }`}
            />
            <span
              className={`font-serif font-bold tracking-wide leading-tight truncate ${
                isCenter ? "text-base sm:text-lg uppercase tracking-[0.14em]" : "text-[13px] sm:text-sm"
              } ${isGlitched ? "italic text-[#b5372f]" : ""}`}
            >
              {isGlitched ? GASLIGHT_LABELS[card.id] : card.label}
            </span>
          </div>
          {card.alert && !showHeatStamp && (
            <span
              className={`shrink-0 px-1 py-0.5 font-mono text-[9px] font-bold border ${
                isActive
                  ? "border-[#8c1d18] text-[#8c1d18]"
                  : "border-[#a83630] bg-[#451412] text-[#f7cbc5]"
              }`}
            >
              !
            </span>
          )}
          {showHeatStamp && (
            <span className="shrink-0 px-1.5 py-0.5 font-mono text-[9px] font-bold border border-[#a83630] bg-[#4a1412] text-[#fce0dc]">
              {suspicionHeat}%
            </span>
          )}
        </div>

        <div
          className={`mt-1 flex items-center justify-between gap-2 font-mono text-[9px] uppercase tracking-[0.14em] ${
            isCenter || isActive ? "text-[#5f4024]" : "text-[#a99173]"
          }`}
        >
          <span className="truncate">{card.sublabel}</span>
          <span className="opacity-75 shrink-0">{card.code}</span>
        </div>
      </button>
    );
  };

  return (
    <div
      className={`relative min-h-screen w-full bg-[#120b08] text-[#f4e6cc] flex flex-col overflow-x-hidden transition-transform duration-700 ${
        reversePruneActive ? "rotate-180 sepia contrast-110" : ""
      }`}
    >
      {/* FULL-BLEED VICTORIAN MULTIVERSE CATHEDRAL HALL BACKDROP */}
      <div
        className="pointer-events-none fixed inset-0 bg-cover bg-center z-0"
        style={{ backgroundImage: "url('/art/office-hall.jpg')" }}
      />
      <div
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            "radial-gradient(ellipse 88% 78% at 50% 35%, rgba(28, 17, 11, 0.42) 0%, rgba(16, 10, 7, 0.78) 72%, rgba(10, 6, 4, 0.93) 100%)",
        }}
      />

      {/* ==================================================================== */}
      {/* TOP ENGRAVED DETECTIVE MURDER BOARD NAVIGATION (NO LEFT SIDEBAR!)    */}
      {/* ==================================================================== */}
      <header className="relative z-30 w-full px-3 sm:px-5 pt-3">
        <div className="max-w-[1400px] mx-auto rounded-[3px] border-2 border-[#6e4c2b] bg-[#1b110b] shadow-[0_18px_42px_rgba(0,0,0,0.85)] overflow-hidden">
          {/* ENGRAVED DARK OAK TOP BEAM: LOGO & TITLE CARVED DIRECTLY INTO THE BOARD */}
          <div className="px-4 sm:px-6 py-3 bg-gradient-to-b from-[#332013] via-[#24160d] to-[#1a1009] border-b-2 border-[#6e4c2b]/80 flex flex-wrap items-center justify-between gap-3">
            {/* Engraved Brass Logo & Department Title */}
            <button
              type="button"
              onClick={() => handleCardClick(CENTER_CARD)}
              className="flex items-center gap-3.5 text-left group cursor-pointer"
            >
              <div className="p-1 border border-[#8e6638]/60 bg-[#170e09] shadow-inner">
                <DoolEmblem size={34} glow />
              </div>
              <div>
                <div className="flex items-baseline gap-2.5 flex-wrap">
                  <span className="font-serif text-xl sm:text-2xl font-bold tracking-[0.22em] text-[#e7c589] [text-shadow:0_-1px_0_rgba(0,0,0,0.95),0_1px_0_rgba(240,204,136,0.25)] leading-none">
                    D.O.O.L.
                  </span>
                  <span className="font-serif text-[10px] sm:text-xs tracking-[0.24em] text-[#bfa06e] uppercase [text-shadow:0_-1px_0_rgba(0,0,0,0.9)]">
                    The Department of Other Lives
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-3 font-mono text-[10px] tracking-[0.16em] text-[#9b8262] uppercase">
                  <span>{subjectCode}</span>
                  <span>Cycle {clock?.cycleNumber ?? 418}</span>
                  <span className="hidden sm:inline text-[#a8b896]">
                    {sprite?.reachable ? "Fly Sprite Live" : "Sprite Standby"}
                  </span>
                </div>
              </div>
            </button>

            {/* Sharp Brass-Framed Utility Controls (Zero Pill Shapes!) */}
            <div className="flex flex-wrap items-center gap-2">
              {suspicionHeat > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    doolAudio.playStampThud();
                    onOpenCoverUp?.();
                  }}
                  title="Internal Affairs is investigating you. Click to bury evidence before you get caught."
                  className="h-9 px-3 rounded-[2px] border border-[#b84a42] bg-[#361412] hover:bg-[#4c1c19] flex items-center gap-1.5 font-mono text-xs font-bold text-[#f7cbc5] transition-colors cursor-pointer"
                >
                  <ShieldAlert className="h-3.5 w-3.5 text-[#e8847c]" />
                  <span>Heat {suspicionHeat}%</span>
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  onSelectSection(
                    "classified-archives",
                    "Approaching Annex R19 Brass Vault..."
                  )
                }
                title="Collect 5 Brass Key Shards to open Annex R19 Vault"
                className={`h-9 px-3 rounded-[2px] border flex items-center gap-1.5 font-mono text-xs font-bold transition-colors cursor-pointer ${
                  vaultOpen || shardCount >= 5
                    ? "bg-[#223424] border-[#82ad86] text-[#dcefdc]"
                    : "bg-[#24160e] border-[#a87e46]/70 text-[#f2d69f] hover:border-[#dfb570]"
                }`}
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span>
                  {vaultOpen ? "R20 Open" : `${Math.min(shardCount, 5)}/5 Shards`}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  doolAudio.playPageTurn();
                  setInboxOpen((prev) => !prev);
                }}
                title="Messages & Department Dispatches"
                aria-label="Open Messages Inbox"
                className="relative h-9 px-2.5 rounded-[2px] border border-[#a87e46]/70 bg-[#24160e] hover:border-[#dfb570] flex items-center gap-1.5 text-[#f2d69f] font-mono text-xs cursor-pointer"
              >
                <Mail className="h-4 w-4" />
                <span className="hidden md:inline">Messages</span>
                {unreadCount > 0 && (
                  <span className="px-1.5 py-0.5 bg-[#9e2724] text-[#fff6e5] font-mono text-[10px] font-bold leading-none">
                    {unreadCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={onToggleMute}
                title={muted ? "Unmute SFX" : "Mute SFX"}
                className="h-9 w-9 rounded-[2px] border border-[#a87e46]/70 bg-[#24160e] hover:border-[#dfb570] flex items-center justify-center text-[#f2d69f] cursor-pointer"
              >
                {muted ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  doolAudio.playKeySnap();
                  setSettingsOpen(true);
                }}
                title="Open Department Settings"
                aria-label="Open Department Settings"
                className="h-9 w-9 rounded-[2px] border border-[#a87e46]/70 bg-[#24160e] hover:border-[#dfb570] flex items-center justify-center text-[#f2d69f] cursor-pointer"
              >
                <Settings className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onLogout}
                title="Seal File & Switch Account"
                className="h-9 px-3 rounded-[2px] border border-[#963b35] bg-[#361513] hover:bg-[#4e1d1a] flex items-center gap-1.5 text-[11px] font-mono uppercase text-[#f6dcc1] cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Switch</span>
              </button>

              <button
                type="button"
                onClick={() => setBoardCollapsed((c) => !c)}
                title={boardCollapsed ? "Expand Murder Board" : "Collapse Murder Board"}
                className="h-9 px-2.5 rounded-[2px] border border-[#a87e46]/55 bg-[#1b110b] hover:border-[#dfb570] flex items-center gap-1 font-mono text-[10px] uppercase text-[#cbb089] cursor-pointer"
              >
                {boardCollapsed ? (
                  <>
                    <span>Board</span>
                    <ChevronDown className="h-3.5 w-3.5" />
                  </>
                ) : (
                  <ChevronUp className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>

          {/* CORK & LINEN MURDER BOARD NAVIGATION SURFACE WITH RED STRINGS */}
          {!boardCollapsed ? (
            <div
              ref={boardRef}
              className="relative px-4 sm:px-7 py-5 overflow-hidden"
              style={{
                backgroundColor: "#241911",
                backgroundImage:
                  "radial-gradient(rgba(184, 146, 90, 0.11) 1px, transparent 1px), radial-gradient(ellipse 80% 100% at 50% 50%, rgba(74, 48, 28, 0.42) 0%, rgba(20, 13, 8, 0.85) 100%)",
                backgroundSize: "14px 14px, 100% 100%",
                boxShadow: "inset 0 6px 24px rgba(0,0,0,0.75)",
              }}
            >
              {/* LIVE MEASURED SVG CRIMSON DETECTIVE STRINGS CONNECTING EVERY PIN TO CENTER OFFICE */}
              {boardDims.w > 0 && boardDims.h > 0 && (
                <svg
                  width={boardDims.w}
                  height={boardDims.h}
                  viewBox={`0 0 ${boardDims.w} ${boardDims.h}`}
                  className="pointer-events-none absolute inset-0 z-10 overflow-visible"
                  aria-hidden="true"
                >
                  {/* Secondary subtle cross-threads */}
                  {strings
                    .filter((s) => s.secondary)
                    .map((s) => (
                      <path
                        key={s.id}
                        d={s.d}
                        fill="none"
                        stroke="#7a1b17"
                        strokeWidth={1.1}
                        strokeOpacity={0.38}
                        strokeDasharray="3 3"
                      />
                    ))}

                  {/* Primary crimson strings connecting EVERY card pin to center OFFICE pin */}
                  {strings
                    .filter((s) => !s.secondary)
                    .map((s) => {
                      const highlighted =
                        activeCardId === s.cardId ||
                        hoveredCard === s.cardId ||
                        activeCardId === "office" ||
                        hoveredCard === "office";
                      return (
                        <g key={s.id}>
                          {/* Cast shadow on corkboard */}
                          <path
                            d={s.d}
                            fill="none"
                            stroke="rgba(0,0,0,0.55)"
                            strokeWidth={highlighted ? 3.2 : 2.4}
                            transform="translate(0, 2.5)"
                          />
                          {/* Taut crimson detective yarn */}
                          <path
                            d={s.d}
                            fill="none"
                            stroke={highlighted ? "#d9352e" : "#9c221d"}
                            strokeWidth={highlighted ? 2.4 : 1.75}
                            strokeOpacity={highlighted ? 0.96 : 0.78}
                            strokeLinecap="round"
                          />
                        </g>
                      );
                    })}
                </svg>
              )}

              {/* PINNED BOARD GRID: 4 LEFT CARDS · CENTER OFFICE HUB · 4 RIGHT CARDS */}
              <nav
                aria-label="Murder board navigation"
                className="relative z-20 grid grid-cols-1 lg:grid-cols-[1fr_210px_1fr] gap-4 lg:gap-7 items-center"
              >
                {/* Left Wing (4 Evidence Cards) */}
                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                  {LEFT_CARDS.map((card) => renderPinnedCard(card, false))}
                </div>

                {/* Dead-Center OFFICE Hub Card (All Red Strings Converge Here!) */}
                <div className="flex flex-col items-center justify-center my-1 lg:my-0">
                  <div className="w-full max-w-[230px]">
                    {renderPinnedCard(CENTER_CARD, true)}
                  </div>
                </div>

                {/* Right Wing (4 Evidence Cards) */}
                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                  {RIGHT_CARDS.map((card) => renderPinnedCard(card, false))}
                </div>
              </nav>
            </div>
          ) : (
            /* Compact Single-Row Pinned Strip When User Collapses Board */
            <div className="px-4 py-2 bg-[#1c130d] flex flex-wrap items-center justify-center gap-2 border-t border-[#6e4c2b]/40">
              {ALL_CARDS.map((card) => {
                const isActive = activeCardId === card.id;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => handleCardClick(card)}
                    className={`px-3 py-1.5 rounded-[2px] border font-serif text-xs transition-colors cursor-pointer ${
                      isActive
                        ? "bg-[#efe0c1] border-[#94211c] text-[#21140b] font-bold"
                        : "bg-[#261a12] border-[#8e6638]/40 text-[#e4cfa9] hover:border-[#cfa258]"
                    }`}
                  >
                    {card.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </header>

      {/* FULL-WIDTH WORKSPACE CANVAS DIRECTLY BELOW THE MURDER BOARD */}
      <main className="relative z-10 flex-1 px-4 sm:px-6 py-5 max-w-[1400px] w-full mx-auto">
        {children}
      </main>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        muted={muted}
        onToggleMute={onToggleMute}
      />

      {/* INTERACTIVE MESSAGES & DISPATCHES DRAWER (Right Side) */}
      {inboxOpen && (
        <div
          className="fixed inset-0 z-[110] bg-black/55 backdrop-blur-[2px] flex justify-end"
          onClick={() => setInboxOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md h-full bg-[#1a110b] border-l border-[#b8925a]/45 shadow-2xl flex flex-col text-[#f5e7ce]"
          >
            <div className="px-5 py-4 border-b border-[#b8925a]/30 bg-[#140c08] flex items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-lg font-bold text-[#f7ebd4]">
                  Messages &amp; Dispatches
                </h2>
                <p className="font-mono text-[10px] tracking-[0.16em] uppercase text-[#c7a879]">
                  {unreadCount > 0
                    ? `${unreadCount} unread wire${unreadCount === 1 ? "" : "s"}`
                    : "All caught up"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && onMarkAllRead && (
                  <button
                    type="button"
                    onClick={() => {
                      doolAudio.playKeySnap();
                      onMarkAllRead();
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[2px] border border-[#b8925a]/45 bg-[#251810] hover:bg-[#322116] text-[11px] font-mono text-[#ebd2a6] cursor-pointer"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark all read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setInboxOpen(false)}
                  aria-label="Close messages"
                  className="h-8 w-8 rounded-[2px] border border-[#b8925a]/45 bg-[#24160f] flex items-center justify-center text-[#e6c690] hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {notifications.length === 0 ? (
                <div className="rounded-[2px] border border-[#b8925a]/25 bg-[#22160f] p-6 text-center text-sm text-[#bba384]">
                  No dispatches on the wire yet. Stir up chaos at the Dinner Table or across timelines and messages will start arriving here.
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`rounded-[2px] border p-4 transition-colors ${
                      n.isRead
                        ? "border-[#b8925a]/20 bg-[#1e140e]/85 text-[#d4c0a4]"
                        : "border-[#c79955]/60 bg-[#2a1b12] text-[#f7ebd4]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#d6a96a]">
                        {n.category.replace(/_/g, " ")}
                      </span>
                      {!n.isRead && (
                        <button
                          type="button"
                          onClick={() => onMarkOneRead?.(n.id)}
                          className="font-mono text-[10px] text-[#e7c589] hover:underline cursor-pointer"
                        >
                          Mark read
                        </button>
                      )}
                    </div>
                    <div className="mt-1 font-serif text-base font-bold text-[#faf0dc]">
                      {n.title}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#d9c5a8]">
                      {n.body}
                    </p>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (!n.isRead) onMarkOneRead?.(n.id);
                          openLinkedRoom(n.linkTarget || "other-lives");
                        }}
                        className="inline-flex items-center gap-1 text-xs font-serif font-semibold text-[#ebd09c] hover:text-white cursor-pointer"
                      >
                        {n.linkTarget === "cover-up"
                          ? "Open Cover-Up Desk"
                          : n.linkTarget === "anomaly-lab"
                            ? "Go to Dinner Table"
                            : "Inspect & Respond"}
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {onSendInboxReply && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const trimmed = replyDraft.trim();
                  if (!trimmed) return;
                  setReplyDraft("");
                  onSendInboxReply(trimmed);
                  setInboxOpen(false);
                }}
                className="p-4 border-t border-[#b8925a]/30 bg-[#140c08] flex items-center gap-2"
              >
                <input
                  type="text"
                  value={replyDraft}
                  onChange={(e) => setReplyDraft(e.target.value)}
                  placeholder="Send a wire to Watson..."
                  className="flex-1 rounded-[2px] border border-[#b8925a]/40 bg-[#22160f] px-3 py-2 text-xs text-[#f7ebd4] placeholder:text-[#9c8669] focus:outline-none focus:border-[#d8ad66]"
                />
                <button
                  type="submit"
                  disabled={!replyDraft.trim()}
                  className="px-3 py-2 rounded-[2px] bg-[#6b2622] hover:bg-[#82302b] text-[#fff4de] text-xs font-serif font-semibold disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
                >
                  Send
                  <Send className="h-3 w-3" />
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
