"use client";

import React, { useEffect, useState } from "react";
import {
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
  onSelectSection: (section: NavSection, transitionLabel?: string) => void;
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

const GASLIGHT_LABELS: Partial<Record<NavSection, string>> = {
  office: "Annex R19",
  "my-file": "Your Alibi",
  "other-lives": "The Better Versions",
  "anomaly-lab": "Pull Up a Chair",
  realities: "Pruned Branches",
  "classified-archives": "Do Not Look Inside",
};

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  alert?: boolean;
  transition: string;
}> = [
  {
    id: "office",
    label: "Office",
    icon: Home,
    transition: "Returning to Main Office Desk...",
  },
  {
    id: "my-file",
    label: "My File",
    icon: FolderOpen,
    transition: "Unsealing Subject Dossier...",
  },
  {
    id: "other-lives",
    label: "Other Lives",
    icon: Users,
    transition: "Opening Your Alternate Lives...",
  },
  {
    id: "anomaly-lab",
    label: "Dinner Table",
    icon: UtensilsCrossed,
    transition: "Opening the Gathering Room...",
  },
  {
    id: "realities",
    label: "Realities",
    icon: Globe,
    transition: "Aligning Twenty-Reality Portal Wheel...",
  },
  {
    id: "investigations",
    label: "Investigations",
    icon: Search,
    transition: "Illuminating Detective Evidence Board...",
  },
  {
    id: "global-incidents",
    label: "Global Incidents",
    icon: Radio,
    alert: true,
    transition: "Connecting to Shared Multiverse Timeline...",
  },
  {
    id: "classified-archives",
    label: "Classified Archives",
    icon: Lock,
    transition: "Approaching Restricted Brass Vault...",
  },
];

export function DepartmentShell({
  activeSection,
  onSelectSection,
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
  const [glitchedTab, setGlitchedTab] = useState<NavSection | null>(null);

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
      onSelectSection("anomaly-lab");
    }
  };

  // Subtle Fourth-Wall UI Gaslighting: briefly flicker one sidebar label when Reality Bleed is active
  useEffect(() => {
    if (bleedLevel <= 0) {
      setGlitchedTab(null);
      return;
    }
    const keys = Object.keys(GASLIGHT_LABELS) as NavSection[];
    const intervalMs = bleedLevel >= 2 ? 9_500 : 24_000;
    const timer = window.setInterval(() => {
      const target = keys[Math.floor(Math.random() * keys.length)];
      setGlitchedTab(target);
      window.setTimeout(() => setGlitchedTab(null), 1900);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [bleedLevel]);

  return (
    <div
      className={`relative min-h-screen w-full bg-[#120b08] text-[#f4e6cc] flex flex-col lg:flex-row overflow-x-hidden transition-transform duration-700 ${
        reversePruneActive ? "rotate-180 sepia contrast-110" : ""
      }`}
    >
      {/* FULL-BLEED VICTORIAN MULTIVERSE CATHEDRAL HALL BACKDROP (Exact Image 3 Atmosphere!) */}
      <div
        className="pointer-events-none fixed inset-0 bg-cover bg-center z-0"
        style={{ backgroundImage: "url('/art/office-hall.jpg')" }}
      />
      <div
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            "radial-gradient(ellipse 85% 75% at 55% 42%, rgba(28, 17, 11, 0.36) 0%, rgba(16, 10, 7, 0.72) 72%, rgba(10, 6, 4, 0.9) 100%)",
        }}
      />

      {/* LEFT CARVED LEATHER & BRASS NAVIGATION STACK: ROCK-SOLID FIXED WHILE WORKSPACE SCROLLS! */}
      <aside className="relative lg:fixed lg:inset-y-0 lg:left-0 lg:w-[248px] lg:overflow-y-auto z-30 shrink-0 p-3 sm:p-4 flex flex-col justify-between bg-gradient-to-b from-[#1e120b]/96 via-[#180f0a]/95 to-[#110a07]/98 border-b lg:border-b-0 lg:border-r-2 border-[#a87b42]/45 shadow-[8px_0_30px_rgba(0,0,0,0.75)]">
        <div>
          {/* Carved Arched Wood D.O.O.L. Crest Plaque */}
          <button
            type="button"
            onClick={() => onSelectSection("office")}
            className="w-full rounded-t-2xl rounded-b-md bg-gradient-to-b from-[#492c1b] via-[#311d12] to-[#23140c] border-2 border-[#c99752]/75 px-3 py-3.5 shadow-lg flex flex-col items-center text-center hover:brightness-110 transition-all"
          >
            <DoolEmblem size={42} glow />
            <div className="mt-1.5 font-serif text-2xl font-bold tracking-[0.16em] text-[#fce4b4] leading-none">
              D.O.O.L.
            </div>
            <div className="mt-1 font-serif text-[9px] tracking-[0.18em] text-[#dfba7d] uppercase">
              THE DEPARTMENT OF OTHER LIVES
            </div>
          </button>

          {/* 7 Tactile Stitched Leather & Brass Nav Tabs */}
          <nav
            aria-label="Department sections"
            className="mt-3 flex lg:flex-col gap-2 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              const isGlitched = glitchedTab === item.id && Boolean(GASLIGHT_LABELS[item.id]);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectSection(item.id, item.transition)}
                  className={`relative shrink-0 flex items-center gap-3 px-3.5 py-2.5 rounded-md text-left transition-all ${
                    isActive ? "leather-nav-tab-active" : "leather-nav-tab"
                  }`}
                >
                  {/* Brass corner rivets */}
                  <span className="pointer-events-none absolute top-1 left-1 h-1 w-1 rounded-full bg-[#e6b96d]/60" />
                  <span className="pointer-events-none absolute bottom-1 right-1 h-1 w-1 rounded-full bg-[#e6b96d]/60" />

                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? "text-[#fff3d2]" : "text-[#e0b26a]"
                    }`}
                  />
                  <span
                    className={`font-serif text-[16px] font-semibold tracking-wide whitespace-nowrap ${
                      isGlitched
                        ? "text-[#e5bc73] italic"
                        : isActive
                          ? "text-[#fff7e3]"
                          : "text-[#ead6b3]"
                    }`}
                  >
                    {isGlitched ? GASLIGHT_LABELS[item.id] : item.label}
                  </span>

                  {item.alert && (
                    <span className="ml-auto flex h-5 w-5 items-center justify-center rounded-full bg-[#8f2320] text-[#fff3de] font-mono text-[11px] font-bold shadow">
                      !
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Brass Status Plaque */}
        <div className="hidden lg:block mt-4 pt-3 border-t border-[#a87b42]/30 space-y-2">
          <div className="rounded bg-black/45 border border-[#b58443]/35 px-3 py-2 text-[10px] font-mono">
            <div className="flex items-center justify-between text-[#f2c676]">
              <span>{subjectCode}</span>
              <span>C-{clock?.cycleNumber ?? 418}</span>
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-emerald-300">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  sprite?.reachable ? "bg-emerald-400 animate-pulse" : "bg-amber-400"
                }`}
              />
              {sprite?.reachable
                ? sprite.connectorConfigured
                  ? "Fly Sprite + OpenRouter"
                  : "Fly Sprite Live"
                : "Sprite Standby"}
            </div>
          </div>
        </div>
      </aside>

      {/* RIGHT MAIN STAGE: Offset by 248px on desktop so fixed sidebar never overlaps or moves */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col lg:ml-[248px]">
        {/* Top-Right Floating Circular Brass Utility Bar (Exact Image 3 Top-Right!) */}
        <header className="flex items-center justify-between gap-3 px-4 sm:px-6 pt-3 pb-1">
          <div className="font-mono text-[10px] tracking-[0.22em] uppercase text-[#efd3a2]/85 drop-shadow bg-black/35 px-3 py-1 rounded-full border border-[#b58443]/35">
            D.O.O.L. // {NAV_ITEMS.find((i) => i.id === activeSection)?.label}
          </div>

          <div className="flex items-center gap-2">
            {/* Live Playable Brass Key Shard Counter -> Jumps to Interactive Vault */}
            <button
              type="button"
              onClick={() =>
                onSelectSection("classified-archives", "Approaching Annex R19 Brass Vault...")
              }
              title="Collect 5 Brass Key Shards (or crack the 3-dial cipher) to open Annex R19 Vault!"
              className={`h-9 px-3 rounded-full border-2 flex items-center gap-1.5 font-mono text-xs font-bold shadow-lg transition-all ${
                vaultOpen || shardCount >= 5
                  ? "bg-emerald-900/90 border-emerald-400 text-emerald-200 animate-pulse"
                  : "bg-[#2a190d]/95 border-[#e3b56c]/80 text-[#ffe3a3] hover:border-[#fff0be]"
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span>{vaultOpen ? "R20 OPEN" : `${Math.min(shardCount, 5)}/5 Shards`}</span>
            </button>

            {suspicionHeat > 0 && (
              <button
                type="button"
                onClick={() => {
                  doolAudio.playStampThud();
                  onOpenCoverUp?.();
                }}
                title="Internal Affairs is investigating you. Click to bury evidence before you get caught."
                className="h-9 px-3 rounded border border-[#b84a42] bg-[#361412]/95 flex items-center gap-1.5 font-mono text-xs font-bold text-[#f7cbc5] hover:bg-[#4c1c19] shadow-lg transition-colors cursor-pointer"
              >
                <ShieldAlert className="h-3.5 w-3.5 text-[#e8847c]" />
                <span>Suspect Heat {suspicionHeat}%</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                doolAudio.playPageTurn();
                setInboxOpen((prev) => !prev);
              }}
              title="Messages & Department Dispatches"
              aria-label="Open Messages Inbox"
              className="relative h-9 w-9 rounded-full border-2 border-[#d4a55f]/75 bg-[#1e130c]/90 flex items-center justify-center text-[#f4cf89] hover:border-[#ffe2a3] shadow-lg cursor-pointer"
            >
              <Mail className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-[#9e2724] text-[#fff6e5] font-mono text-[9px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              title={muted ? "Unmute SFX" : "Mute SFX"}
              className="h-9 w-9 rounded-full border-2 border-[#d4a55f]/75 bg-[#1e130c]/90 flex items-center justify-center text-[#f4cf89] hover:border-[#ffe2a3] shadow-lg"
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
              className="h-9 w-9 rounded-full border-2 border-[#d4a55f]/75 bg-[#1e130c]/90 flex items-center justify-center text-[#f4cf89] hover:border-[#ffe2a3] shadow-lg cursor-pointer"
            >
              <Settings className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onLogout}
              title="Seal File & Switch Account"
              className="h-9 px-3 rounded-full border-2 border-[#b5453d]/80 bg-[#3a1614]/90 flex items-center gap-1.5 text-[10px] font-mono uppercase text-[#fce3c0] hover:bg-[#57201d] shadow-lg"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Switch</span>
            </button>
          </div>
        </header>

        {/* Workspace Canvas */}
        <main className="flex-1 px-4 sm:px-6 py-4 max-w-[1380px] w-full mx-auto">
          {children}
        </main>
      </div>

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
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#b8925a]/45 bg-[#251810] hover:bg-[#322116] text-[11px] font-mono text-[#ebd2a6] cursor-pointer"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark all read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setInboxOpen(false)}
                  aria-label="Close messages"
                  className="h-8 w-8 rounded-full border border-[#b8925a]/45 bg-[#24160f] flex items-center justify-center text-[#e6c690] hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {notifications.length === 0 ? (
                <div className="rounded-md border border-[#b8925a]/25 bg-[#22160f] p-6 text-center text-sm text-[#bba384]">
                  No dispatches on the wire yet. Stir up chaos at the Dinner Table or across timelines and messages will start arriving here.
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`rounded-md border p-4 transition-colors ${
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
                  className="flex-1 rounded border border-[#b8925a]/40 bg-[#22160f] px-3 py-2 text-xs text-[#f7ebd4] placeholder:text-[#9c8669] focus:outline-none focus:border-[#d8ad66]"
                />
                <button
                  type="submit"
                  disabled={!replyDraft.trim()}
                  className="px-3 py-2 rounded bg-[#6b2622] hover:bg-[#82302b] text-[#fff4de] text-xs font-serif font-semibold disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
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
