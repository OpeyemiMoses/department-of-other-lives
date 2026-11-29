"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  CheckCheck,
  ChevronRight,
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
import { ManhuntStatePayload } from "@/lib/manhunt-types";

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
  showingBoard: boolean;
  onShowBoard: () => void;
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
  onOpenBarnabyLocker?: () => void;
  manhunt?: ManhuntStatePayload | null;
  onReturnToR01?: () => void;
  onDismissSticky?: (stickyId: string) => void;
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
  detail: string;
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
    detail: "Personal timeline, origin record, and pre-birth archive notes.",
    code: "FILE-01",
    icon: FolderOpen,
    tilt: "-rotate-[1.6deg]",
    transition: "Unsealing Subject Dossier...",
  },
  {
    id: "other-lives",
    section: "other-lives",
    label: "Other Lives",
    sublabel: "Alternate Selves",
    detail: "Speak one-on-one, interrogate, steal their life, or eliminate rivals.",
    code: "ALT-05",
    icon: Users,
    tilt: "rotate-[1.3deg]",
    transition: "Opening Your Alternate Lives...",
  },
  {
    id: "dinner-table",
    section: "anomaly-lab",
    label: "Dinner Table",
    sublabel: "Thanksgiving Room",
    detail: "Seat alternate versions, pull animals or custom realities, spark chaos.",
    code: "TBL-99",
    icon: UtensilsCrossed,
    tilt: "rotate-[1.5deg]",
    transition: "Opening the Gathering Room...",
  },
  {
    id: "realities",
    section: "realities",
    label: "Realities",
    sublabel: "20 Timelines",
    detail: "Cross the meridian portal wheel and scan rifts across all 20 branches.",
    code: "R01-R20",
    icon: Globe,
    tilt: "-rotate-[1.2deg]",
    transition: "Aligning Twenty-Reality Portal Wheel...",
  },
];

const CENTER_CARD: BoardCardDef = {
  id: "office",
  section: "office",
  label: "Office",
  sublabel: "Main Desk Hub",
  detail: "Watson's desk, key shard mission, active cases, and dossier summary.",
  code: "HUB-00",
  icon: Home,
  tilt: "rotate-0",
  transition: "Entering Main Office Desk...",
};

const RIGHT_CARDS: BoardCardDef[] = [
  {
    id: "investigations",
    section: "investigations",
    label: "Investigations",
    sublabel: "Active Cases",
    detail: "Examine UV clues, crack contradictions, and rule on personal cases.",
    code: "CASE-06",
    icon: Search,
    tilt: "-rotate-[1.3deg]",
    transition: "Illuminating Detective Evidence Board...",
  },
  {
    id: "cover-up",
    section: "anomaly-lab",
    label: "Cover-Up & Rifts",
    sublabel: "Bury Evidence",
    detail: "Steal lives, erase selves, lie low to drop heat, or frame a scapegoat.",
    code: "IA-HEAT",
    icon: ShieldAlert,
    tilt: "rotate-[1.6deg]",
    transition: "Opening Cover-Up & Rifts Desk...",
  },
  {
    id: "global-incidents",
    section: "global-incidents",
    label: "Global Incidents",
    sublabel: "Shared Wire",
    detail: "Corroborate anomalies shifting the shared Department timeline.",
    code: "WIRE-12",
    icon: Radio,
    tilt: "rotate-[1.1deg]",
    alert: true,
    transition: "Connecting to Shared Multiverse Timeline...",
  },
  {
    id: "classified-archives",
    section: "classified-archives",
    label: "Classified Archives",
    sublabel: "Brass Vault",
    detail: "Turn the 3-dial cipher on Annex R19 and unseal Coordinate R20.",
    code: "ANNEX-19",
    icon: Lock,
    tilt: "-rotate-[1.5deg]",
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
  showingBoard,
  onShowBoard,
  activeSection,
  activeSubTab,
  onSelectSection,
  onOpenDinnerTable,
  subjectCode,
  subjectName,
  unreadCount,
  notifications = [],
  onMarkOneRead,
  onMarkAllRead,
  onSendInboxReply,
  suspicionHeat = 0,
  onOpenCoverUp,
  onOpenBarnabyLocker,
  manhunt,
  onReturnToR01,
  onDismissSticky,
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

  const currentCard =
    ALL_CARDS.find((c) => c.id === activeCardId) || CENTER_CARD;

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
    if (bleedLevel <= 0 || !showingBoard) {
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
  }, [bleedLevel, showingBoard]);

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
      sag = 18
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
      const sag = Math.min(34, Math.max(12, dist * 0.065));
      lines.push({
        id: `hub-${card.id}`,
        cardId: card.id,
        d: makeCurve(hub, pt, sag),
      });
    }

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
        d: makeCurve(getCenter(aEl), getCenter(bEl), 12),
        secondary: true,
      });
    }

    setBoardDims({ w: boardRect.width, h: boardRect.height });
    setStrings(lines);
  }, []);

  useLayoutEffect(() => {
    if (!showingBoard) return;
    recomputeStrings();
    const raf = window.requestAnimationFrame(recomputeStrings);
    const t = window.setTimeout(recomputeStrings, 180);
    const board = boardRef.current;
    if (!board || typeof ResizeObserver === "undefined") {
      return () => {
        window.cancelAnimationFrame(raf);
        window.clearTimeout(t);
      };
    }
    const ro = new ResizeObserver(() => recomputeStrings());
    ro.observe(board);
    window.addEventListener("resize", recomputeStrings);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(t);
      ro.disconnect();
      window.removeEventListener("resize", recomputeStrings);
    };
  }, [showingBoard, recomputeStrings, suspicionHeat, manhunt]);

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

  const utilityBar = (
    <div className="flex flex-wrap items-center gap-2">
      {manhunt?.pilotedSelf && (
        <div className="h-9 px-2.5 rounded-[2px] border border-[#c99b56] bg-[#2e1c11] flex items-center gap-2 font-mono text-[11px] text-[#fbe3b8]">
          <span>
            Piloting: {manhunt.pilotedSelf.name} ({manhunt.pilotedSelf.realityCode})
          </span>
          {onReturnToR01 && (
            <button
              type="button"
              onClick={() => {
                doolAudio.playKeySnap();
                onReturnToR01();
              }}
              className="px-1.5 py-0.5 border border-[#c99b56]/70 bg-[#4a2b17] hover:bg-[#5e3820] text-[10px] uppercase tracking-wider text-[#fff2d6] cursor-pointer"
            >
              Return R01
            </button>
          )}
        </div>
      )}

      {suspicionHeat > 0 && (
        <button
          type="button"
          onClick={() => {
            doolAudio.playStampThud();
            onOpenCoverUp?.();
          }}
          title="Internal Affairs is investigating you. Click to bury evidence or lie low."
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
        {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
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
    </div>
  );

  const renderPinnedCard = (card: BoardCardDef, isCenter = false) => {
    const Icon = card.icon;
    const isGlitched = glitchedCard === card.id && Boolean(GASLIGHT_LABELS[card.id]);
    const showHeatStamp = card.id === "cover-up" && suspicionHeat > 0;

    return (
      <button
        key={card.id}
        type="button"
        onClick={() => handleCardClick(card)}
        onMouseEnter={() => setHoveredCard(card.id)}
        onMouseLeave={() => setHoveredCard(null)}
        className={`group relative w-full text-left transition-all duration-200 cursor-pointer select-none ${card.tilt} hover:rotate-0 hover:-translate-y-1 rounded-[2px] ${
          isCenter
            ? "bg-gradient-to-b from-[#f7ebd0] to-[#e4caa0] border-2 border-[#8c1d18] text-[#21140b] shadow-[0_18px_36px_rgba(0,0,0,0.82)] px-6 py-6"
            : "bg-gradient-to-b from-[#f0e1c4] to-[#dcc399] border border-[#7c5834] text-[#23150b] shadow-[0_10px_24px_rgba(0,0,0,0.72)] hover:border-[#94211c] hover:from-[#f7ebd0] px-4 py-4"
        }`}
      >
        {/* Top Crimson Pushpin (Exact Anchor Point For SVG Red Strings!) */}
        <span
          ref={(el) => {
            pinRefs.current[card.id] = el;
          }}
          aria-hidden="true"
          className={`absolute left-1/2 -translate-x-1/2 z-30 flex items-center justify-center rounded-full shadow-[0_3px_7px_rgba(0,0,0,0.85)] ${
            isCenter
              ? "-top-3 h-6 w-6 bg-gradient-to-br from-[#e03e36] via-[#a31d17] to-[#4f0b09] border border-[#f5c79e]/80"
              : "-top-2.5 h-4 w-4 bg-gradient-to-br from-[#cc322b] via-[#8b1814] to-[#3f0908] border border-[#f0c597]/65 group-hover:scale-110 transition-transform"
          }`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[#ffe2dc]/75 -translate-x-[1px] -translate-y-[1px]" />
        </span>

        {/* Aged Masking Tape Corners on Center OFFICE Hub */}
        {isCenter && (
          <>
            <span className="pointer-events-none absolute -top-1.5 left-3 w-8 h-2.5 bg-[#d9c49e]/80 -rotate-12 border border-[#7c5d37]/30" />
            <span className="pointer-events-none absolute -top-1.5 right-3 w-8 h-2.5 bg-[#d9c49e]/80 rotate-12 border border-[#7c5d37]/30" />
          </>
        )}

        <div className="flex items-start justify-between gap-2 mt-1">
          <div className="flex items-center gap-2.5 min-w-0">
            <Icon
              className={`shrink-0 ${isCenter ? "h-5 w-5" : "h-4 w-4"} text-[#7e1f1b]`}
            />
            <span
              className={`font-serif font-bold tracking-wide leading-tight ${
                isCenter
                  ? "text-2xl uppercase tracking-[0.18em]"
                  : "text-base sm:text-lg"
              } ${isGlitched ? "italic text-[#a3241e]" : ""}`}
            >
              {isGlitched ? GASLIGHT_LABELS[card.id] : card.label}
            </span>
          </div>
          {card.alert && !showHeatStamp && (
            <span className="shrink-0 px-1.5 py-0.5 font-mono text-[10px] font-bold border border-[#8c1d18] bg-[#8c1d18] text-[#fff4de]">
              !
            </span>
          )}
          {showHeatStamp && (
            <span className="shrink-0 px-1.5 py-0.5 font-mono text-[10px] font-bold border border-[#8c1d18] bg-[#8c1d18] text-[#fff4de]">
              HEAT {suspicionHeat}%
            </span>
          )}
        </div>

        <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[#6d4c2a]">
          {card.sublabel} · {card.code}
        </div>

        <p
          className={`mt-2 leading-snug text-[#452e1a] ${
            isCenter ? "text-xs sm:text-sm" : "text-xs"
          }`}
        >
          {card.detail}
        </p>

        <div className="mt-3 pt-2 border-t border-[#8a653c]/30 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#7a211d] font-semibold">
          <span>{isCenter ? "Enter Office" : "Open File"}</span>
          <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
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
            "radial-gradient(ellipse 88% 78% at 50% 35%, rgba(28, 17, 11, 0.42) 0%, rgba(16, 10, 7, 0.78) 72%, rgba(10, 6, 4, 0.94) 100%)",
        }}
      />

      {showingBoard ? (
        /* ================================================================== */
        /* MODE 1: FULL-SCREEN MURDER BOARD ONLY (NOTHING STACKED UNDERNEATH) */
        /* ================================================================== */
        <div className="relative z-20 flex-1 flex flex-col p-3 sm:p-5 lg:p-6 min-h-screen">
          <div className="flex-1 max-w-[1440px] w-full mx-auto rounded-[3px] border-[3px] border-[#6b4827] bg-[#1a100a] shadow-[0_24px_60px_rgba(0,0,0,0.92)] flex flex-col overflow-hidden">
            {/* ENGRAVED DARK OAK TOP BEAM: LOGO & TITLE CARVED DIRECTLY INTO THE BOARD */}
            <div className="px-5 sm:px-7 py-4 bg-gradient-to-b from-[#352113] via-[#24160d] to-[#190f09] border-b-2 border-[#6e4c2b] flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="p-1.5 border border-[#8e6638]/65 bg-[#150c07] shadow-inner">
                  <DoolEmblem size={40} glow />
                </div>
                <div>
                  <div className="flex items-baseline gap-3 flex-wrap">
                    <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-[0.24em] text-[#e8c68a] [text-shadow:0_-1px_0_rgba(0,0,0,0.95),0_1px_0_rgba(244,210,145,0.28)] leading-none">
                      D.O.O.L.
                    </h1>
                    <span className="font-serif text-xs sm:text-sm tracking-[0.26em] text-[#c2a16e] uppercase [text-shadow:0_-1px_0_rgba(0,0,0,0.95)]">
                      The Department of Other Lives
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-3 font-mono text-[10px] tracking-[0.18em] text-[#9e8564] uppercase">
                    <span>Subject: {subjectName} ({subjectCode})</span>
                    <span>Cycle {clock?.cycleNumber ?? 418}</span>
                    <span className="text-[#a8b896]">
                      {sprite?.reachable ? "Fly Sprite Live" : "Sprite Standby"}
                    </span>
                  </div>
                </div>
              </div>

              {utilityBar}
            </div>

            {/* FULL-SCREEN CORK & LINEN DETECTIVE MURDER BOARD */}
            <div
              ref={boardRef}
              className="relative flex-1 flex flex-col justify-center px-5 sm:px-9 lg:px-12 py-8 sm:py-10 overflow-hidden"
              style={{
                backgroundColor: "#261a11",
                backgroundImage:
                  "radial-gradient(rgba(184, 146, 90, 0.13) 1px, transparent 1px), radial-gradient(ellipse 75% 85% at 50% 50%, rgba(88, 57, 33, 0.48) 0%, rgba(20, 13, 8, 0.9) 100%)",
                backgroundSize: "16px 16px, 100% 100%",
                boxShadow: "inset 0 10px 36px rgba(0,0,0,0.8)",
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
                  {strings
                    .filter((s) => s.secondary)
                    .map((s) => (
                      <path
                        key={s.id}
                        d={s.d}
                        fill="none"
                        stroke="#7a1b17"
                        strokeWidth={1.25}
                        strokeOpacity={0.42}
                        strokeDasharray="4 4"
                      />
                    ))}

                  {strings
                    .filter((s) => !s.secondary)
                    .map((s) => {
                      const highlighted =
                        hoveredCard === s.cardId || hoveredCard === "office";
                      return (
                        <g key={s.id}>
                          <path
                            d={s.d}
                            fill="none"
                            stroke="rgba(0,0,0,0.6)"
                            strokeWidth={highlighted ? 3.8 : 2.8}
                            transform="translate(0, 3)"
                          />
                          <path
                            d={s.d}
                            fill="none"
                            stroke={highlighted ? "#e63b33" : "#ad241f"}
                            strokeWidth={highlighted ? 2.8 : 2.1}
                            strokeOpacity={highlighted ? 0.98 : 0.86}
                            strokeLinecap="round"
                          />
                        </g>
                      );
                    })}
                </svg>
              )}

              {/* HAUNTED MURDER BOARD: STICKY NOTES TAPED BEHIND YOUR BACK */}
              {manhunt?.stickyNotes && manhunt.stickyNotes.length > 0 && (
                <div className="relative z-20 max-w-[1320px] w-full mx-auto mb-5 flex flex-wrap items-start justify-between gap-3">
                  {manhunt.stickyNotes.slice(0, 2).map((note, idx) => (
                    <div
                      key={note.id}
                      className={`relative max-w-sm bg-[#efe0ae] border border-[#a88a4d] text-[#281b0c] px-3.5 py-2.5 shadow-[0_8px_18px_rgba(0,0,0,0.65)] ${
                        idx % 2 === 0 ? "-rotate-[1.2deg]" : "rotate-[1.1deg]"
                      }`}
                    >
                      <span className="pointer-events-none absolute -top-1.5 left-1/2 -translate-x-1/2 w-10 h-2.5 bg-[#d6c295]/85 border border-[#8c7041]/30" />
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-mono text-[10px] uppercase tracking-wider font-bold text-[#7a211d]">
                          Note from {note.author}
                        </span>
                        {onDismissSticky && (
                          <button
                            type="button"
                            onClick={() => onDismissSticky(note.id)}
                            aria-label="Remove sticky note"
                            className="text-[#5e4223] hover:text-[#8c1d18] cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      <p className="mt-1 font-serif italic text-xs leading-snug text-[#2d1e0e]">
                        &ldquo;{note.text}&rdquo;
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {/* FULL-SCREEN PINNED EVIDENCE CONSTELLATION: 4 LEFT · CENTER OFFICE · 4 RIGHT */}
              <nav
                aria-label="Murder board navigation"
                className="relative z-20 grid grid-cols-1 lg:grid-cols-[1fr_270px_1fr] gap-6 lg:gap-10 items-center max-w-[1320px] w-full mx-auto"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 lg:gap-6">
                  {LEFT_CARDS.map((card) => renderPinnedCard(card, false))}
                </div>

                <div className="flex flex-col items-center justify-center gap-3.5 my-2 lg:my-0">
                  <div className="w-full max-w-[270px]">
                    {renderPinnedCard(CENTER_CARD, true)}
                  </div>

                  {/* HAUNTED BOARD SELF-EDIT: "SUSPECT: YOU" TAG WHEN HEAT >= 30 OR WARRANT ACTIVE */}
                  {(suspicionHeat >= 30 || manhunt?.warrantIssued || manhunt?.activeVerdictStamp) && (
                    <button
                      type="button"
                      onClick={() => {
                        doolAudio.playStampThud();
                        onOpenCoverUp?.();
                      }}
                      className="w-full max-w-[270px] -rotate-[1.5deg] hover:rotate-0 transition-transform bg-[#2c110f] border-2 border-[#a82620] px-3.5 py-2.5 text-left shadow-[0_10px_22px_rgba(0,0,0,0.8)] cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#f59c95]">
                          {manhunt?.warrantIssued
                            ? "WARRANT: ARREST ON SIGHT"
                            : "SUSPECT: YOU"}
                        </span>
                        <span className="font-mono text-[10px] font-bold text-[#ffdbd6]">
                          {suspicionHeat}%
                        </span>
                      </div>
                      <div className="mt-1 font-serif text-xs text-[#f2d6c8]">
                        {manhunt?.activeVerdictStamp
                          ? `Stamped Verdict: ${manhunt.activeVerdictStamp}`
                          : "Internal Affairs pinned your name beneath the Office desk. Click to bury evidence or face Tribunal."}
                      </div>
                    </button>
                  )}

                  {/* TORN EMPTY CHAIRS STRIP WHEN ALTERNATE SELVES ARE ELIMINATED */}
                  {manhunt?.eliminatedSelves && manhunt.eliminatedSelves.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        doolAudio.playPageTurn();
                        onOpenDinnerTable?.();
                      }}
                      className="w-full max-w-[270px] rotate-[1.2deg] hover:rotate-0 transition-transform bg-[#e6d6b5] border border-dashed border-[#6b4827] px-3.5 py-2 text-left text-[#2a1a0e] shadow-[0_8px_16px_rgba(0,0,0,0.65)] cursor-pointer"
                    >
                      <div className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#7a1d19]">
                        Empty Chairs: {manhunt.eliminatedSelves.length} Deceased
                      </div>
                      <div className="mt-0.5 font-serif text-[11px] text-[#4c331c] truncate">
                        {manhunt.eliminatedSelves
                          .map((e) => `${e.name} (${e.realityCode})`)
                          .join(", ")}
                      </div>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 lg:gap-6">
                  {RIGHT_CARDS.map((card) => renderPinnedCard(card, false))}
                </div>
              </nav>

              {/* BOTTOM BOARD STRIP: UNCLE BARNABY'S CONTRABAND LOCKER & PROMPT */}
              <div className="relative z-20 mt-7 max-w-[1320px] w-full mx-auto flex flex-wrap items-center justify-between gap-4 border-t border-[#6e4c2b]/35 pt-4">
                <div className="font-mono text-[11px] tracking-[0.18em] uppercase text-[#bfa582]/85">
                  Select any pinned file on the board to step inside
                </div>
                {onOpenBarnabyLocker && (
                  <button
                    type="button"
                    onClick={() => {
                      doolAudio.playKeySnap();
                      onOpenBarnabyLocker();
                    }}
                    className="relative px-4 py-2 rounded-[2px] bg-[#2a190e] hover:bg-[#3b2313] border border-[#b6894a] text-[#f5ddb0] font-mono text-[11px] uppercase tracking-[0.15em] shadow-[0_8px_18px_rgba(0,0,0,0.65)] flex items-center gap-2.5 cursor-pointer transition-colors"
                  >
                    <KeyRound className="h-3.5 w-3.5 text-[#dfb570]" />
                    <span>
                      Barnaby&apos;s Contraband Locker
                      {manhunt?.unlockedR00 ? " · R00 Unlocked" : " · R00 Key"}
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 text-[#dfb570]" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ================================================================== */
        /* MODE 2: INSIDE A ROOM (SEPARATE PAGE + "GO BACK TO BOARD" BUTTON!) */
        /* ================================================================== */
        <>
          <header className="sticky top-0 z-30 w-full bg-[#1a100a]/96 border-b-2 border-[#6e4c2b] backdrop-blur-sm shadow-[0_8px_28px_rgba(0,0,0,0.75)]">
            <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    doolAudio.playPageTurn();
                    onShowBoard();
                  }}
                  className="h-9 px-3.5 rounded-[2px] border border-[#c99b56] bg-[#2f1d11] hover:bg-[#412817] text-[#fce8c2] font-serif text-sm font-semibold inline-flex items-center gap-2 shadow cursor-pointer transition-colors"
                >
                  <ArrowLeft className="h-4 w-4 text-[#e3b86e]" />
                  <span>Go Back to Board</span>
                </button>

                <div className="flex items-center gap-2.5 pl-1 border-l border-[#6e4c2b]/60">
                  <DoolEmblem size={24} />
                  <div className="leading-tight">
                    <div className="font-serif text-base font-bold tracking-wide text-[#f4e2c2]">
                      {currentCard.label}
                    </div>
                    <div className="font-mono text-[9px] uppercase tracking-[0.18em] text-[#a98e6a]">
                      D.O.O.L. · {currentCard.code}
                    </div>
                  </div>
                </div>
              </div>

              {utilityBar}
            </div>
          </header>

          <main className="relative z-10 flex-1 px-4 sm:px-6 py-5 max-w-[1400px] w-full mx-auto">
            {children}
          </main>
        </>
      )}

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
