"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  CassetteTape,
  Dna,
  Eye,
  FileCode2,
  Flame,
  HardDrive,
  Play,
  RefreshCw,
  Scissors,
  Send,
  Sparkles,
  Square,
  Stamp,
  Terminal,
  Upload,
  Users,
  Volume2,
  Zap,
} from "lucide-react";
import {
  IllustratedPortrait,
  PortraitVariant,
} from "@/components/art/IllustratedPortrait";
import { UNHINGED_FORMS } from "@/components/weird/RealityBleedEngine";
import {
  voicemailAudio,
  VoicemailVoiceProfile,
} from "@/lib/voicemail-audio";
import { doolAudio } from "@/lib/audio";

export type AnomalySubTab = "convergence" | "disk" | "voicemails" | "splice";

interface AlternateItem {
  id: string;
  realityCode: string;
  name: string;
  title: string;
  status: string;
  biography: string;
  personality: string;
  secrets?: string[];
  character?: { id: string; code: string; name: string; role: string } | null;
}

interface ConvergenceTurn {
  speakerName: string;
  realityCode: string;
  mood: string;
  text: string;
  interrupted?: string | null;
  isUncleU99?: boolean;
}

interface DiskFileMeta {
  name: string;
  fullPath: string;
  sizeBytes: number;
  inode: number;
  mode: string;
  ownerLabel: string;
  classification: "FORBIDDEN" | "REDACTED" | "CONTRABAND" | "AUDIT_LOG" | "USER_PLANTED";
  mtime: string;
  atime: string;
  snoopedCount: number;
  lastSnoopedAt: string | null;
}

interface HostTelemetry {
  hostname: string;
  platform: string;
  kernel: string;
  pid: number;
  uptimeSeconds: number;
  memoryRssMb: number;
  storageRoot: string;
  runningInSprite: boolean;
}

interface VoicemailState {
  callerName: string;
  realityCode: string;
  voiceProfile: VoicemailVoiceProfile;
  transcript: string;
  recordedAtLabel: string;
  frequencyMhz: string;
  anomalyTag: string;
}

interface AnomalyLabViewProps {
  subjectName: string;
  subjectCode: string;
  initialSubTab?: AnomalySubTab;
  bleedLevel: number;
  onChangeBleedLevel: (level: number) => void;
  onTriggerFormAudit: (formIdx: number) => void;
  onTriggerReversePrune: (callerName: string) => void;
  onAwardShard?: (sourceId: string, label: string) => void;
  onJumpToOtherLives?: () => void;
}

const DINNER_PROMPTS = [
  "Be honest: which one of us actually ruined our life?",
  "Fly.io says our Linux Sprite is low on RAM — who gets pruned tonight?",
  "Pass the cranberry dossier and confess the worst secret you're hiding!",
  "Wait — prove to me that I'm the real R01 Prime and not a backup branch.",
];

const ALT_VARIANTS: PortraitVariant[] = [
  "alt-0",
  "alt-1",
  "alt-2",
  "alt-3",
  "alt-4",
];

function getVariantForSpeaker(
  realityCode: string,
  isUncle?: boolean,
  alternates?: AlternateItem[]
): PortraitVariant {
  if (isUncle || realityCode === "U-99") return "uncle-u99";
  if (realityCode === "R-ERR") return "chimera";
  const idx = alternates?.findIndex((a) => a.realityCode === realityCode) ?? -1;
  if (idx >= 0) return ALT_VARIANTS[idx % ALT_VARIANTS.length];
  if (realityCode === "R02") return "alt-0";
  if (realityCode === "R09") return "alt-1";
  if (realityCode === "R12") return "alt-2";
  if (realityCode === "R14") return "alt-3";
  return "alt-4";
}

function getVoiceProfileForSpeaker(
  realityCode: string,
  isUncle?: boolean,
  alternates?: AlternateItem[]
): VoicemailVoiceProfile {
  if (isUncle || realityCode === "U-99") return "uncle-u99";
  if (realityCode === "R-ERR") return "chimera";
  const idx = alternates?.findIndex((a) => a.realityCode === realityCode) ?? -1;
  if (idx >= 0) return `alt-${idx % 5}` as VoicemailVoiceProfile;
  return "alt-0";
}

export function AnomalyLabView({
  subjectName,
  subjectCode,
  initialSubTab = "convergence",
  bleedLevel,
  onChangeBleedLevel,
  onTriggerFormAudit,
  onTriggerReversePrune,
  onAwardShard,
  onJumpToOtherLives,
}: AnomalyLabViewProps) {
  const [subTab, setSubTab] = useState<AnomalySubTab>(initialSubTab);
  const [alternates, setAlternates] = useState<AlternateItem[]>([]);
  const [loadingAlts, setLoadingAlts] = useState(true);

  // 1. Convergence Table State
  const [inviteUncle, setInviteUncle] = useState(true);
  const [topicDraft, setTopicDraft] = useState("");
  const [tableTurns, setTableTurns] = useState<ConvergenceTurn[]>([]);
  const [tableChaos, setTableChaos] = useState(24);
  const [watsonWhisper, setWatsonWhisper] = useState<string>(
    "All five alternate versions of you seated around one candlelit table. Do NOT mention RAM quotas or Uncle Barnaby."
  );
  const [leakedNote, setLeakedNote] = useState<string | null>(null);
  const [tableLoading, setTableLoading] = useState(false);
  const [tableError, setTableError] = useState<string | null>(null);

  // 2. Haunted Sprite Disk Inspector State
  const [diskFiles, setDiskFiles] = useState<DiskFileMeta[]>([]);
  const [diskTelemetry, setDiskTelemetry] = useState<HostTelemetry | null>(null);
  const [diskDir, setDiskDir] = useState<string>("");
  const [snoopCount, setSnoopCount] = useState(0);
  const [diskLoading, setDiskLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<DiskFileMeta | null>(null);
  const [fileContent, setFileContent] = useState<string>("");
  const [snoopAlert, setSnoopAlert] = useState<string | null>(null);
  const [plantName, setPlantName] = useState("prime_warning.txt");
  const [plantBody, setPlantBody] = useState("");
  const [planting, setPlanting] = useState(false);
  const [plantSuccess, setPlantSuccess] = useState<string | null>(null);

  // 3. Intercepted 144 Hz Voicemail Tape Deck State
  const [activeVoicemail, setActiveVoicemail] = useState<VoicemailState | null>(null);
  const [voicemailLoadingId, setVoicemailLoadingId] = useState<string | null>(null);
  const [voicemailPlaying, setVoicemailPlaying] = useState(false);
  const [oscBars, setOscBars] = useState<number[]>(Array(16).fill(10));

  // 4. Timeline Splice Chamber State
  const [sourceAId, setSourceAId] = useState<string>("");
  const [sourceBId, setSourceBId] = useState<string>("");
  const [splicing, setSplicing] = useState(false);
  const [spliceResult, setSpliceResult] = useState<{
    alternateLife: AlternateItem;
    openingOutburst: string;
  } | null>(null);
  const [spliceError, setSpliceError] = useState<string | null>(null);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  useEffect(() => {
    return () => {
      voicemailAudio.stop();
    };
  }, []);

  const loadAlternates = useCallback(async () => {
    setLoadingAlts(true);
    try {
      const res = await fetch("/api/alternate-lives", { cache: "no-store" });
      const data = await res.json();
      if (Array.isArray(data.alternateLives)) {
        setAlternates(data.alternateLives);
        if (data.alternateLives.length >= 2) {
          setSourceAId((prev) => prev || data.alternateLives[0].id);
          setSourceBId((prev) => prev || data.alternateLives[1].id);
        }
      }
    } finally {
      setLoadingAlts(false);
    }
  }, []);

  const loadSpriteDisk = useCallback(async () => {
    setDiskLoading(true);
    try {
      const res = await fetch("/api/anomalies/disk", { cache: "no-store" });
      const data = await res.json();
      if (res.ok && data.files) {
        setDiskFiles(data.files);
        setDiskTelemetry(data.telemetry || null);
        setDiskDir(data.directory || "");
        setSnoopCount(data.snoopCount || 0);
      }
    } finally {
      setDiskLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAlternates();
    loadSpriteDisk();
  }, [loadAlternates, loadSpriteDisk]);

  /* === CONVERGENCE TABLE ACTION === */
  const runTableTopic = async (topic: string) => {
    if (!topic.trim() || tableLoading) return;
    setTableLoading(true);
    setTableError(null);
    setTopicDraft("");
    doolAudio.playStampThud();

    try {
      const res = await fetch("/api/anomalies/convergence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: topic.trim(),
          inviteUncle,
          previousLines: tableTurns.slice(-10).map((t) => ({
            speaker: t.speakerName,
            realityCode: t.realityCode,
            text: t.text,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.proposal?.turns) {
        setTableError(data.error || "Convergence signal collapsed — try again.");
        return;
      }

      const incoming: ConvergenceTurn[] = data.proposal.turns;
      setTableTurns((prev) => [...prev, ...incoming]);
      setTableChaos((prev) =>
        Math.min(100, prev + (data.proposal.tableChaosDelta ?? 16))
      );
      if (data.proposal.watsonWhisper) {
        setWatsonWhisper(data.proposal.watsonWhisper);
      }
      if (data.proposal.leakedDiskNote) {
        setLeakedNote(data.proposal.leakedDiskNote);
      }
      doolAudio.playPageTurn();
      onAwardShard?.("convergence-table", "Convened all Alternate Selves at The Convergence Table");
      loadSpriteDisk();
    } catch {
      setTableError("Failed to reach the Fly.io Sprite Convergence orchestrator.");
    } finally {
      setTableLoading(false);
    }
  };

  /* === HAUNTED SPRITE DISK ACTIONS === */
  const openDiskFile = async (fileName: string) => {
    setDiskLoading(true);
    setSnoopAlert(null);
    doolAudio.playPageTurn();
    try {
      const res = await fetch("/api/anomalies/disk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "read", fileName }),
      });
      const data = await res.json();
      if (res.ok && data.file) {
        setSelectedFile(data.file);
        setFileContent(data.content || "");
        setSnoopAlert(data.snoopAlert || null);
        if (data.file.classification === "FORBIDDEN") {
          doolAudio.playStampThud();
        }
        onAwardShard?.("sprite-disk-snoop", "Snooped hidden files on the Fly.io Sprite Linux disk");
        loadSpriteDisk();
      }
    } finally {
      setDiskLoading(false);
    }
  };

  const handlePlantFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!plantName.trim() || !plantBody.trim() || planting) return;
    setPlanting(true);
    setPlantSuccess(null);
    try {
      const res = await fetch("/api/anomalies/disk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "write",
          fileName: plantName.trim(),
          content: plantBody.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.file) {
        doolAudio.playKeyUnlock();
        setPlantSuccess(data.message || "File written to Sprite disk!");
        setPlantBody("");
        setSelectedFile(data.file);
        await loadSpriteDisk();
        await openDiskFile(data.file.name);
      }
    } finally {
      setPlanting(false);
    }
  };

  /* === 144 Hz INTERCEPTED VOICEMAIL ACTION === */
  const interceptAndPlayVoicemail = async (opts: {
    id: string;
    alternateLifeId?: string;
    isUncleU99?: boolean;
  }) => {
    setVoicemailLoadingId(opts.id);
    voicemailAudio.stop();
    setVoicemailPlaying(false);
    try {
      const res = await fetch("/api/anomalies/voicemail", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          alternateLifeId: opts.alternateLifeId,
          isUncleU99: Boolean(opts.isUncleU99),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.voicemail?.transcript) return;

      const vm: VoicemailState = {
        callerName: data.callerName,
        realityCode: data.realityCode,
        voiceProfile: data.voiceProfile as VoicemailVoiceProfile,
        transcript: data.voicemail.transcript,
        recordedAtLabel: data.voicemail.recordedAtLabel || "03:14 AM // 144 Hz",
        frequencyMhz: data.voicemail.frequencyMhz || "144.00 Hz",
        anomalyTag: data.voicemail.anomalyTag || "INTERCEPTED SIGNAL",
      };
      setActiveVoicemail(vm);
      onAwardShard?.("voicemail-144hz", "Intercepted a 144 Hz alternate-life voicemail");

      await voicemailAudio.playVoicemail({
        text: vm.transcript,
        voiceProfile: vm.voiceProfile,
        onLevels: setOscBars,
        onStart: () => setVoicemailPlaying(true),
        onEnd: () => setVoicemailPlaying(false),
      });
    } finally {
      setVoicemailLoadingId(null);
    }
  };

  const playDirectLineThroughTape = async (turn: ConvergenceTurn) => {
    const profile = getVoiceProfileForSpeaker(
      turn.realityCode,
      turn.isUncleU99,
      alternates
    );
    await voicemailAudio.playVoicemail({
      text: turn.text,
      voiceProfile: profile,
      onStart: () => setVoicemailPlaying(true),
      onEnd: () => setVoicemailPlaying(false),
    });
  };

  /* === TIMELINE SPLICE CHAMBER ACTION === */
  const handleSplice = async () => {
    if (!sourceAId || !sourceBId || sourceAId === sourceBId || splicing) return;
    setSplicing(true);
    setSpliceError(null);
    setSpliceResult(null);
    doolAudio.playPortalTransit();

    try {
      const res = await fetch("/api/anomalies/splice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceAId, sourceBId }),
      });
      const data = await res.json();
      if (!res.ok || !data.alternateLife) {
        setSpliceError(data.error || "Timeline splice destabilized.");
        return;
      }
      doolAudio.playKeyUnlock();
      setSpliceResult({
        alternateLife: data.alternateLife,
        openingOutburst: data.openingOutburst,
      });
      onAwardShard?.("chimera-splice", "Spliced 2 timelines into a cursed 6th Chimera (R-ERR)");
      loadAlternates();
      loadSpriteDisk();
    } catch {
      setSpliceError("Could not reach the Timeline Splice Chamber.");
    } finally {
      setSplicing(false);
    }
  };

  return (
    <div className="space-y-5 pb-24">
      {/* HEADER BANNER */}
      <div className="relative overflow-hidden rounded-2xl border-2 border-[#d17aff]/65 bg-gradient-to-r from-[#210f29]/95 via-[#2e1424]/95 to-[#162129]/95 px-5 py-4 shadow-[0_14px_45px_rgba(0,0,0,0.75)]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 font-mono text-[10px] tracking-[0.25em] text-[#ea9eff] uppercase">
              <span className="h-2 w-2 rounded-full bg-[#e36bff] animate-ping" />
              ANNEX U-99 // LIVE FLY.IO SPRITE ANOMALY LAB
            </div>
            <h1 className="mt-1 font-serif text-2xl sm:text-3xl font-bold text-[#fff4de]">
              The Unsanctioned Wing — Convergence, Sprite Disk &amp; Splicing
            </h1>
            <p className="mt-0.5 text-xs sm:text-sm text-[#e5cde8]">
              Where all 5 versions of <strong>{subjectName}</strong> argue live, leave real files on the Fly.io Linux Sprite disk, call on 144 Hz, and refuse to stay inside their dossiers.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-black/55 border border-[#8cf5a2]/50 font-mono text-[10px] text-[#9affb3]">
              HOST: {diskTelemetry?.hostname || "dool-agent"} • PID {diskTelemetry?.pid || "—"}
            </span>
            <span className="px-3 py-1 rounded-full bg-black/55 border border-[#e39cff]/50 font-mono text-[10px] text-[#f2b8ff]">
              BLEED: {bleedLevel === 0 ? "CALM" : bleedLevel === 1 ? "UNCANNY" : "UNHINGED"}
            </span>
          </div>
        </div>

        {/* 4 SUB-TABS */}
        <div className="mt-4 flex flex-wrap gap-2">
          {(
            [
              { id: "convergence", label: "🕯️ Convergence Table", badge: "LIVE GROUP" },
              { id: "disk", label: "🖥️ Sprite Linux Disk", badge: `${diskFiles.length} FILES` },
              { id: "voicemails", label: "📼 144 Hz Voicemails", badge: "AUDIO DSP" },
              { id: "splice", label: "🧬 Splice & Bleed Lab", badge: "R-ERR / 44-B" },
            ] as const
          ).map((t) => {
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  doolAudio.playKeySnap();
                  setSubTab(t.id);
                }}
                className={`px-4 py-2 rounded-lg font-serif text-sm font-bold flex items-center gap-2 border-2 transition-all cursor-pointer ${
                  active
                    ? "bg-gradient-to-b from-[#6e2466] to-[#41143d] border-[#f4b0ff] text-white shadow-[0_0_20px_rgba(224,112,255,0.45)]"
                    : "bg-black/45 border-[#a87b42]/45 text-[#e8d5b3] hover:border-[#e0a2ff]/70"
                }`}
              >
                <span>{t.label}</span>
                <span className="font-mono text-[9px] px-1.5 py-0.5 rounded bg-black/55 text-[#ffd88a]">
                  {t.badge}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ==================================================================== */}
      {/* TAB 1: THE CONVERGENCE TABLE (ALL 5 SELVES + UNCLE BARNABY U-99)      */}
      {/* ==================================================================== */}
      {subTab === "convergence" && (
        <div className="space-y-4">
          {/* Seated Table Roster Bar */}
          <div className="wood-panel rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-mono text-[10px] tracking-[0.22em] text-[#f5cf87] uppercase flex items-center gap-1.5">
                  <Flame className="h-3.5 w-3.5 text-amber-400" />
                  THE CONVERGENCE TABLE — THANKSGIVING FROM ANOTHER DIMENSION
                </div>
                <div className="font-serif text-lg font-bold text-[#fff3da]">
                  All {alternates.length} Versions of You Seated Around One Candlelit Table
                </div>
              </div>

              {/* Chaos Meter + Uncle Barnaby Toggle */}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    doolAudio.playKeySnap();
                    setInviteUncle((v) => !v);
                  }}
                  className={`px-3 py-1.5 rounded-full border-2 font-mono text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    inviteUncle
                      ? "bg-[#1a3a22] border-[#8eff9d] text-[#c7ffd0] shadow-[0_0_14px_rgba(142,255,157,0.35)]"
                      : "bg-black/45 border-[#8f6c47] text-[#baa280]"
                  }`}
                >
                  <span>🥃 Uncle Barnaby (U-99):</span>
                  <span>{inviteUncle ? "CRASHING TABLE" : "LOCKED IN /tmp"}</span>
                </button>

                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/55 border border-[#d6a65d]/50">
                  <span className="font-mono text-[10px] text-[#f2c676]">CHAOS</span>
                  <div className="w-20 h-2 rounded-full bg-[#24160e] overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-amber-400 via-fuchsia-500 to-red-500 transition-all duration-500"
                      style={{ width: `${tableChaos}%` }}
                    />
                  </div>
                  <span className="font-mono text-[11px] font-bold text-[#ffe5a3]">
                    {tableChaos}%
                  </span>
                </div>
              </div>
            </div>

            {/* Portrait Seating Ring */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {alternates.map((alt, idx) => (
                <div
                  key={alt.id}
                  className="rounded-lg bg-black/45 border border-[#b58443]/40 p-2 flex items-center gap-2"
                >
                  <div className="h-11 w-10 shrink-0 rounded overflow-hidden border border-[#d4a55f]/50">
                    <IllustratedPortrait
                      variant={
                        alt.realityCode === "R-ERR"
                          ? "chimera"
                          : ALT_VARIANTS[idx % ALT_VARIANTS.length]
                      }
                      realityCode={alt.realityCode}
                      className="h-full w-full"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="font-mono text-[9px] font-bold text-[#f2c472]">
                      {alt.realityCode}
                    </div>
                    <div className="font-serif text-xs font-bold text-[#fff3da] truncate">
                      {alt.name}
                    </div>
                  </div>
                </div>
              ))}

              {/* Anomaly U-99 Folding Chair */}
              <div
                className={`rounded-lg p-2 flex items-center gap-2 border-2 transition-all ${
                  inviteUncle
                    ? "bg-[#15291a]/80 border-[#84f294]/70"
                    : "bg-black/30 border-dashed border-[#705538] opacity-50"
                }`}
              >
                <div className="h-11 w-10 shrink-0 rounded overflow-hidden border border-[#84f294]/60">
                  <IllustratedPortrait
                    variant="uncle-u99"
                    realityCode="U-99"
                    className="h-full w-full"
                  />
                </div>
                <div className="min-w-0">
                  <div className="font-mono text-[9px] font-bold text-[#98ff9e]">
                    U-99 • UNPRUNABLE
                  </div>
                  <div className="font-serif text-xs font-bold text-[#eaffea] truncate">
                    Uncle Barnaby
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Live Group Argument Stream */}
          <div className="wood-panel rounded-2xl overflow-hidden flex flex-col">
            <div className="px-5 py-3 bg-gradient-to-r from-[#2c152e] via-[#341a14] to-[#1e120b] border-b border-[#b58443]/40 flex flex-wrap items-center justify-between gap-2">
              <div className="font-mono text-xs text-[#f5cf87] flex items-center gap-2">
                <Users className="h-4 w-4 text-[#eb9cff]" />
                <span>LIVE MULTI-AGENT TRANSCRIPT (SAVED TO convergence_minutes.log ON SPRITE)</span>
              </div>
              {voicemailPlaying && (
                <button
                  type="button"
                  onClick={() => {
                    voicemailAudio.stop();
                    setVoicemailPlaying(false);
                  }}
                  className="px-2.5 py-1 rounded bg-[#8a1f1c] text-white font-mono text-[10px] flex items-center gap-1"
                >
                  <Square className="h-3 w-3" /> Stop Tape
                </button>
              )}
            </div>

            <div className="p-5 space-y-3.5 min-h-[300px] max-h-[460px] overflow-y-auto">
              {tableTurns.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <div className="font-serif text-xl text-[#fce4b4]">
                    The candles are lit. All five of you are staring silently across the mahogany table.
                  </div>
                  <p className="text-xs font-mono text-[#cbb28d] max-w-lg mx-auto">
                    Throw a provocation onto the table below — your alternate selves will argue WITH EACH OTHER live via the Fly.io Sprite + OpenRouter Connector (and call you out if you snooped their Sprite disk files or signed Form 44-B!).
                  </p>
                </div>
              ) : (
                tableTurns.map((turn, i) => {
                  const isUncle = Boolean(turn.isUncleU99 || turn.realityCode === "U-99");
                  const isChimera = turn.realityCode === "R-ERR";
                  return (
                    <motion.div
                      key={`${turn.speakerName}-${i}`}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: (i % 4) * 0.14 }}
                      className={`flex items-start gap-3 rounded-xl p-3.5 border-2 shadow-md ${
                        isUncle
                          ? "bg-gradient-to-r from-[#162d1c] to-[#272013] border-[#8eff9d]/70 text-[#ecffef]"
                          : isChimera
                            ? "bg-gradient-to-r from-[#2c1038] to-[#112a36] border-[#ff66e6]/70 text-[#fce8ff]"
                            : "bg-gradient-to-b from-[#faf0dc] to-[#ead7b2] border-[#8b5d31] text-[#22160d]"
                      }`}
                    >
                      <div className="h-14 w-12 shrink-0 rounded overflow-hidden border border-[#8f6332]/70 shadow">
                        <IllustratedPortrait
                          variant={getVariantForSpeaker(
                            turn.realityCode,
                            isUncle,
                            alternates
                          )}
                          realityCode={turn.realityCode}
                          className="h-full w-full"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`font-serif text-sm font-bold ${
                                isUncle
                                  ? "text-[#a4ffad]"
                                  : isChimera
                                    ? "text-[#ff8ef0]"
                                    : "text-dool-burgundy"
                              }`}
                            >
                              {turn.speakerName}
                            </span>
                            <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-black/25 font-bold">
                              {turn.realityCode}
                            </span>
                            <span className="font-mono text-[9px] uppercase px-1.5 py-0.5 rounded bg-black/15">
                              {turn.mood}
                            </span>
                            {turn.interrupted && (
                              <span className="font-mono text-[9px] italic opacity-80">
                                ↳ cutting off {turn.interrupted}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => playDirectLineThroughTape(turn)}
                            title="Hear this line through the 144 Hz voice filter"
                            className={`px-2 py-0.5 rounded font-mono text-[9px] inline-flex items-center gap-1 border cursor-pointer ${
                              isUncle || isChimera
                                ? "border-white/30 text-white hover:bg-white/10"
                                : "border-[#8b5d31]/50 text-[#5e3a1a] hover:bg-[#d8be8e]"
                            }`}
                          >
                            <Volume2 className="h-3 w-3" /> Hear
                          </button>
                        </div>
                        <p className="mt-1.5 font-serif text-[15px] leading-snug">
                          &ldquo;{turn.text}&rdquo;
                        </p>
                      </div>
                    </motion.div>
                  );
                })
              )}

              {tableLoading && (
                <div className="rounded-xl bg-[#2a152e]/85 border border-[#e39cff]/60 p-4 text-center font-serif italic text-sm text-[#f7dcff] flex items-center justify-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#f09eff] animate-spin" />
                  All {alternates.length} versions of you are talking over each other on the Fly.io Sprite...
                </div>
              )}

              {tableError && (
                <div className="rounded-lg bg-[#5b1d1b] border border-[#df6d69] p-3 font-mono text-xs text-[#ffe0de]">
                  {tableError}
                </div>
              )}
            </div>

            {/* Watson's Whisper + Sprite Disk Note */}
            <div className="px-5 py-2.5 bg-black/50 border-t border-[#b58443]/35 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="font-serif italic text-[#f2d6a4]">
                🦉 <strong>Watson whispers:</strong> &ldquo;{watsonWhisper}&rdquo;
              </div>
              {leakedNote && (
                <div className="font-mono text-[10px] text-[#9affb3] bg-black/55 px-2.5 py-1 rounded border border-[#65d484]/40">
                  {leakedNote}
                </div>
              )}
            </div>

            {/* Dinner Provocation Chips + Free Input */}
            <div className="p-4 bg-black/40 border-t border-[#b58443]/40 space-y-3">
              <div className="grid sm:grid-cols-2 gap-2">
                {DINNER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={tableLoading || loadingAlts}
                    onClick={() => runTableTopic(prompt)}
                    className="text-left px-3.5 py-2 rounded-lg bg-[#f6e8cb] hover:bg-[#fff4dc] border border-[#8e6236] font-serif text-xs sm:text-sm font-semibold text-[#22160d] transition-all disabled:opacity-45 cursor-pointer"
                  >
                    🕯️ &ldquo;{prompt}&rdquo;
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runTableTopic(topicDraft);
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={topicDraft}
                  onChange={(e) => setTopicDraft(e.target.value)}
                  disabled={tableLoading}
                  placeholder={`Throw any topic, accusation, or Thanksgiving question onto the table...`}
                  className="flex-1 rounded-full bg-[#1a110b] border-2 border-[#c89652]/65 px-4 py-2.5 text-sm text-[#fff4de] placeholder:text-[#9c8264] focus:outline-none focus:border-[#f09eff]"
                />
                <button
                  type="submit"
                  disabled={tableLoading || !topicDraft.trim()}
                  className="gold-bevel-btn px-5 py-2.5 rounded-full inline-flex items-center gap-1.5 font-serif text-sm font-bold disabled:opacity-40 cursor-pointer"
                >
                  Stir Chaos
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 2: HAUNTED FLY.IO SPRITE LINUX DISK INSPECTOR                    */}
      {/* ==================================================================== */}
      {subTab === "disk" && (
        <div className="space-y-4">
          {/* Live Linux Host Bar */}
          <div className="rounded-xl bg-[#0c1210] border-2 border-[#4cc97a]/55 px-4 py-3 font-mono text-xs text-[#a5f5bf] flex flex-wrap items-center justify-between gap-3 shadow-lg">
            <div className="flex items-center gap-2">
              <Terminal className="h-4 w-4 text-[#58f293]" />
              <span className="font-bold">
                sprite@{diskTelemetry?.hostname || "dool-agent"}:{diskDir || `/home/sprite/annex-memory/${subjectCode}`} $ ls -la
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px]">
              <span>OS: {diskTelemetry?.platform || "Linux"}</span>
              <span>RSS: {diskTelemetry?.memoryRssMb ?? 0}MB</span>
              <span className="text-[#ff9b9b] font-bold">
                SNOOP TRAPS TRIGGERED: {snoopCount}
              </span>
              <button
                type="button"
                onClick={loadSpriteDisk}
                className="px-2.5 py-1 rounded bg-[#183324] hover:bg-[#234d36] border border-[#58f293]/50 inline-flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className={`h-3 w-3 ${diskLoading ? "animate-spin" : ""}`} />
                Refresh
              </button>
            </div>
          </div>

          <AnimatePresence>
            {snoopAlert && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="rounded-xl bg-[#541418] border-2 border-[#ff7070] px-4 py-3 font-mono text-xs text-[#ffe3e3] flex items-center gap-2 shadow-lg"
              >
                <Eye className="h-4 w-4 text-[#ff8787] shrink-0 animate-pulse" />
                <span>{snoopAlert}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-5 items-start">
            {/* LEFT: REAL LINUX DIRECTORY LISTING */}
            <div className="rounded-2xl bg-[#0e1513] border-2 border-[#428f61]/60 overflow-hidden shadow-xl">
              <div className="px-4 py-3 bg-[#14241e] border-b border-[#428f61]/45 flex items-center justify-between">
                <div className="font-mono text-xs font-bold text-[#95f5b4] flex items-center gap-1.5">
                  <HardDrive className="h-4 w-4" />
                  LIVE SPRITE FILESYSTEM
                </div>
                <span className="font-mono text-[10px] text-[#7cc998]">
                  REAL LINUX INODES
                </span>
              </div>

              <div className="divide-y divide-[#254534]">
                {diskFiles.map((file) => {
                  const active = selectedFile?.name === file.name;
                  return (
                    <button
                      key={file.name}
                      type="button"
                      onClick={() => openDiskFile(file.name)}
                      className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                        active
                          ? "bg-[#1d3b2d] text-white"
                          : "hover:bg-[#152920] text-[#cdebd7]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold truncate flex items-center gap-1.5">
                          <FileCode2 className="h-3.5 w-3.5 text-[#75eb9d] shrink-0" />
                          {file.name}
                        </span>
                        <span
                          className={`font-mono text-[9px] px-1.5 py-0.5 rounded font-bold shrink-0 ${
                            file.classification === "FORBIDDEN"
                              ? "bg-[#8f1f24] text-[#ffe1e1]"
                              : file.classification === "CONTRABAND"
                                ? "bg-[#1c5e2c] text-[#caffd6]"
                                : file.classification === "USER_PLANTED"
                                  ? "bg-[#6b267d] text-[#f8d4ff]"
                                  : "bg-[#3d311a] text-[#ffe3a3]"
                          }`}
                        >
                          {file.classification}
                        </span>
                      </div>
                      <div className="mt-1 font-mono text-[10px] text-[#7ba88d] flex items-center justify-between">
                        <span>
                          {file.mode} • {file.ownerLabel}
                        </span>
                        <span>
                          {file.sizeBytes}B • ino:{file.inode}
                        </span>
                      </div>
                      {file.snoopedCount > 0 && (
                        <div className="mt-1 font-mono text-[9px] text-[#ff9898]">
                          👁 Snooped {file.snoopedCount}× (characters notified)
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Plant Your Own File Onto the Sprite Disk! */}
              <form
                onSubmit={handlePlantFile}
                className="p-4 border-t-2 border-[#428f61]/45 bg-[#0a100e] space-y-2.5"
              >
                <div className="font-mono text-[10px] tracking-[0.16em] text-[#e5a8ff] uppercase flex items-center gap-1.5">
                  <Upload className="h-3.5 w-3.5" />
                  PLANT A FILE ON THE SPRITE DISK (THEY WILL READ IT!)
                </div>
                <input
                  type="text"
                  value={plantName}
                  onChange={(e) => setPlantName(e.target.value)}
                  placeholder="filename.txt"
                  className="w-full rounded bg-[#14201c] border border-[#428f61]/60 px-3 py-1.5 font-mono text-xs text-[#dcffe6] focus:outline-none focus:border-[#8dffb3]"
                />
                <textarea
                  rows={2}
                  value={plantBody}
                  onChange={(e) => setPlantBody(e.target.value)}
                  placeholder="Leave a message on the Sprite disk for Watson & your Alternate Selves to discover..."
                  className="w-full rounded bg-[#14201c] border border-[#428f61]/60 px-3 py-1.5 font-mono text-xs text-[#dcffe6] focus:outline-none focus:border-[#8dffb3]"
                />
                <button
                  type="submit"
                  disabled={planting || !plantBody.trim()}
                  className="w-full py-2 rounded bg-[#21663c] hover:bg-[#2a804b] text-white font-mono text-xs font-bold uppercase tracking-wider disabled:opacity-40 cursor-pointer"
                >
                  {planting ? "Writing to Linux FS..." : "echo > Write Directly to Sprite Disk"}
                </button>
                {plantSuccess && (
                  <div className="font-mono text-[10px] text-[#8dffb3]">
                    ✓ {plantSuccess}
                  </div>
                )}
              </form>
            </div>

            {/* RIGHT: FILE VIEWER */}
            <div className="rounded-2xl bg-[#0b110f] border-2 border-[#428f61]/60 overflow-hidden min-h-[440px] flex flex-col shadow-xl">
              <div className="px-4 py-3 bg-[#14241e] border-b border-[#428f61]/45 flex items-center justify-between">
                <div className="font-mono text-xs text-[#b6f7ca] truncate">
                  {selectedFile
                    ? `$ cat ${selectedFile.fullPath}`
                    : "$ select any file on the left to inspect the Sprite's real Linux disk"}
                </div>
                {selectedFile && (
                  <span className="font-mono text-[10px] text-[#7cc998] shrink-0">
                    {selectedFile.sizeBytes} bytes
                  </span>
                )}
              </div>

              <div className="flex-1 p-5 font-mono text-xs sm:text-[13px] leading-relaxed text-[#d9ffe6] whitespace-pre-wrap overflow-x-auto">
                {selectedFile ? (
                  fileContent
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-center py-16 text-[#7ba88d] space-y-2">
                    <Terminal className="h-10 w-10 opacity-60" />
                    <p className="max-w-md">
                      Every file on the left physically exists on the Fly.io Sprite&apos;s persistent Linux filesystem. Open <strong className="text-[#ff9c9c]">watson_private_psych_eval.txt</strong> or <strong className="text-[#ff9c9c]">alt_r02_deleted_drafts.md</strong> — then talk to Watson or your alternates to watch them catch you snooping!
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 3: INTERCEPTED 144 Hz LO-FI VOICEMAIL TAPE DECK                  */}
      {/* ==================================================================== */}
      {subTab === "voicemails" && (
        <div className="space-y-5">
          {/* Vintage Cassette Receiver + Live Web Audio Oscilloscope */}
          <div className="wood-panel rounded-2xl p-5 border-2 border-[#d4a259]/70 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-xl bg-[#29140c] border-2 border-[#e0ab58] flex items-center justify-center text-[#ffd785]">
                  <CassetteTape
                    className={`h-6 w-6 ${voicemailPlaying ? "animate-spin" : ""}`}
                  />
                </div>
                <div>
                  <div className="font-mono text-[10px] tracking-[0.22em] text-[#f5cf87] uppercase">
                    ANNEX R19 INTERCEPT RECEIVER • 144.00 Hz BANDPASS + TAPE FLUTTER DSP
                  </div>
                  <div className="font-serif text-xl font-bold text-[#fff4de]">
                    {activeVoicemail
                      ? `Now Playing: ${activeVoicemail.callerName} (${activeVoicemail.realityCode})`
                      : "Select Any Alternate Self or Anomaly U-99 to Intercept a Midnight Voicemail"}
                  </div>
                </div>
              </div>

              {voicemailPlaying && (
                <button
                  type="button"
                  onClick={() => {
                    voicemailAudio.stop();
                    setVoicemailPlaying(false);
                  }}
                  className="px-4 py-2 rounded-full bg-[#9b221e] hover:bg-[#b52a25] text-white font-mono text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Square className="h-3.5 w-3.5" />
                  Stop Tape
                </button>
              )}
            </div>

            {/* Live 16-Bar Web Audio Oscilloscope + Transcript */}
            <div className="rounded-xl bg-[#0e0b0a] border border-[#b58443]/50 p-4 space-y-3">
              <div className="flex items-end justify-center gap-1.5 h-16 px-2">
                {oscBars.map((h, i) => (
                  <div
                    key={i}
                    className="flex-1 rounded-t transition-all duration-75"
                    style={{
                      height: `${voicemailPlaying ? h : 10}%`,
                      background: voicemailPlaying
                        ? i % 2 === 0
                          ? "linear-gradient(to top, #c84bff, #ffd67d)"
                          : "linear-gradient(to top, #48e5a4, #82f4ff)"
                        : "#3a281d",
                    }}
                  />
                ))}
              </div>

              {activeVoicemail ? (
                <div className="pt-2 border-t border-[#b58443]/30 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-[#e8b86b]">
                    <span>{activeVoicemail.recordedAtLabel}</span>
                    <span>
                      {activeVoicemail.frequencyMhz} • {activeVoicemail.anomalyTag}
                    </span>
                  </div>
                  <p className="font-serif italic text-base sm:text-lg text-[#fff2d6] leading-relaxed">
                    &ldquo;{activeVoicemail.transcript}&rdquo;
                  </p>
                </div>
              ) : (
                <div className="text-center font-mono text-[11px] text-[#9e8669]">
                  AWAITING 144 Hz CARRIER LOCK — CLICK ANY TAPE BELOW TO HEAR A REAL NEURAL VOICE THROUGH THE VINTAGE TELEPHONE FILTER
                </div>
              )}
            </div>
          </div>

          {/* Tape Grid: All Alternates + Uncle Barnaby U-99 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Highlighted Uncle Barnaby U-99 Contraband Tape */}
            <div className="rounded-xl bg-gradient-to-b from-[#17301d] to-[#111e14] border-2 border-[#7ff593]/75 p-4 flex flex-col justify-between gap-3 shadow-lg">
              <div className="flex items-center gap-3">
                <div className="h-16 w-14 shrink-0 rounded overflow-hidden border border-[#7ff593]/60">
                  <IllustratedPortrait
                    variant="uncle-u99"
                    realityCode="U-99"
                    className="h-full w-full"
                  />
                </div>
                <div>
                  <div className="font-mono text-[10px] font-bold text-[#98ffaa]">
                    TAPE #U-99 • CONTRABAND
                  </div>
                  <div className="font-serif text-lg font-bold text-white">
                    Uncle Barnaby Vance
                  </div>
                  <div className="text-xs text-[#bfeac7]">
                    Calling from /tmp/.gravy_meridian (survived 14 checkpoints)
                  </div>
                </div>
              </div>
              <button
                type="button"
                disabled={voicemailLoadingId !== null}
                onClick={() =>
                  interceptAndPlayVoicemail({ id: "u99", isUncleU99: true })
                }
                className="w-full py-2.5 rounded-lg bg-[#247a3c] hover:bg-[#2d964b] text-white font-mono text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer"
              >
                <Play className="h-3.5 w-3.5" />
                {voicemailLoadingId === "u99"
                  ? "Tuning 144.99 Hz..."
                  : "Play Uncle U-99 Voicemail"}
              </button>
            </div>

            {alternates.map((alt, idx) => (
              <div
                key={alt.id}
                className="parchment-clipboard rounded-xl p-4 flex flex-col justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <div className="h-16 w-14 shrink-0 rounded overflow-hidden border border-[#7c5834]/60">
                    <IllustratedPortrait
                      variant={
                        alt.realityCode === "R-ERR"
                          ? "chimera"
                          : ALT_VARIANTS[idx % ALT_VARIANTS.length]
                      }
                      realityCode={alt.realityCode}
                      className="h-full w-full"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="font-mono text-[10px] font-bold text-dool-burgundy">
                      TAPE #{alt.realityCode} • 144 Hz
                    </div>
                    <div className="font-serif text-base font-bold text-[#22160d] truncate">
                      {alt.name}
                    </div>
                    <div className="text-xs text-[#593c23] truncate">
                      {alt.title}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={voicemailLoadingId !== null}
                  onClick={() =>
                    interceptAndPlayVoicemail({
                      id: alt.id,
                      alternateLifeId: alt.id,
                    })
                  }
                  className="w-full py-2.5 rounded-lg bg-[#3b2113] hover:bg-[#57311c] text-[#ffe8ba] font-mono text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5" />
                  {voicemailLoadingId === alt.id
                    ? "Intercepting Signal..."
                    : `Play ${alt.realityCode} Voicemail`}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 4: TIMELINE SPLICE CHAMBER + FOURTH-WALL & FORM 44-B CONTROLS    */}
      {/* ==================================================================== */}
      {subTab === "splice" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          {/* LEFT: TIMELINE SPLICE CHAMBER (CREATE CURSED 6TH CHIMERA!) */}
          <div className="wood-panel rounded-2xl p-5 border-2 border-[#e06eff]/65 space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-xl bg-[#34103f] border-2 border-[#f28aff] flex items-center justify-center text-[#ffa8ff]">
                <Dna className="h-6 w-6" />
              </div>
              <div>
                <div className="font-mono text-[10px] tracking-[0.22em] text-[#f09eff] uppercase">
                  ILLEGAL SPRITE MEMORY FUSION • SPAWNS BRANCH R-ERR
                </div>
                <h2 className="font-serif text-xl font-bold text-white">
                  Timeline Splice Chamber (Create a 6th Chimera Self)
                </h2>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-[#e7d4ee] leading-relaxed">
              Fuse any <strong>two</strong> of your Alternate Selves into ONE cursed, persistent 6th Chimera entity saved permanently to your file. It shares one skull, argues with <em>itself</em> mid-sentence, shows up in <strong>Other Lives</strong>, and joins <strong>The Convergence Table</strong>.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-mono text-[10px] uppercase text-[#f5cf87] mb-1">
                  Source Branch A
                </label>
                <select
                  value={sourceAId}
                  onChange={(e) => setSourceAId(e.target.value)}
                  className="w-full rounded-lg bg-[#191014] border-2 border-[#c89652]/65 px-3 py-2 text-xs font-serif text-[#fff4de]"
                >
                  {alternates.map((a) => (
                    <option key={a.id} value={a.id}>
                      [{a.realityCode}] {a.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase text-[#f5cf87] mb-1">
                  Source Branch B
                </label>
                <select
                  value={sourceBId}
                  onChange={(e) => setSourceBId(e.target.value)}
                  className="w-full rounded-lg bg-[#191014] border-2 border-[#c89652]/65 px-3 py-2 text-xs font-serif text-[#fff4de]"
                >
                  {alternates.map((a) => (
                    <option key={a.id} value={a.id}>
                      [{a.realityCode}] {a.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="button"
              disabled={splicing || !sourceAId || !sourceBId || sourceAId === sourceBId}
              onClick={handleSplice}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#7d1c87] via-[#b82c8b] to-[#236b87] hover:brightness-110 border-2 border-[#ff9eff] text-white font-mono text-xs font-bold uppercase tracking-widest inline-flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(232,85,197,0.45)] disabled:opacity-45 cursor-pointer"
            >
              <Zap className="h-4 w-4" />
              {splicing
                ? "Splicing Memory Pages on Fly Sprite..."
                : "⚡ Splice Timelines into Cursed 6th Chimera"}
            </button>

            {spliceError && (
              <div className="rounded-lg bg-[#5b1d1b] border border-[#df6d69] p-3 font-mono text-xs text-[#ffe0de]">
                {spliceError}
              </div>
            )}

            {spliceResult && (
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="rounded-xl bg-gradient-to-r from-[#280d33] to-[#112c38] border-2 border-[#6cf7ff] p-4 space-y-3"
              >
                <div className="flex items-start gap-3">
                  <div className="h-24 w-20 shrink-0 rounded overflow-hidden border-2 border-[#ff66e6]">
                    <IllustratedPortrait
                      variant="chimera"
                      realityCode="R-ERR"
                      className="h-full w-full"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="font-mono text-[10px] font-bold text-[#7df9ff]">
                      NEW PERSISTENT ENTITY SPAWNED • BRANCH R-ERR
                    </div>
                    <div className="font-serif text-lg font-bold text-white">
                      {spliceResult.alternateLife.name}
                    </div>
                    <div className="font-serif italic text-xs text-[#f6b8ff]">
                      {spliceResult.alternateLife.title}
                    </div>
                    <p className="mt-2 font-serif text-sm text-[#fff1ff] bg-black/40 p-2.5 rounded border border-[#ff66e6]/40">
                      &ldquo;{spliceResult.openingOutburst}&rdquo;
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {onJumpToOtherLives && (
                    <button
                      type="button"
                      onClick={onJumpToOtherLives}
                      className="gold-bevel-btn px-4 py-1.5 rounded-lg font-serif text-xs font-bold cursor-pointer"
                    >
                      Interrogate Chimera in Other Lives →
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSubTab("convergence")}
                    className="px-4 py-1.5 rounded-lg bg-black/50 border border-[#7df9ff]/60 font-mono text-[11px] text-[#a8fbff] cursor-pointer"
                  >
                    Bring Chimera to Convergence Table →
                  </button>
                </div>
              </motion.div>
            )}
          </div>

          {/* RIGHT: FOURTH-WALL REALITY BLEED + MANDATORY FORM 44-B + PRUNE TEST */}
          <div className="wood-panel rounded-2xl p-5 border-2 border-[#d4a259]/65 space-y-5">
            <div>
              <div className="font-mono text-[10px] tracking-[0.22em] text-[#f5cf87] uppercase flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
                FOURTH-WALL REALITY BLEED &amp; PSYCHOLOGICAL WARFARE
              </div>
              <h2 className="mt-1 font-serif text-xl font-bold text-[#fff4de]">
                Sprite Reality Bleed Control Deck
              </h2>
            </div>

            {/* Reality Bleed Dial */}
            <div className="rounded-xl bg-black/45 border border-[#b58443]/40 p-4 space-y-2.5">
              <div className="font-mono text-[10px] text-[#f5cf87] uppercase">
                BROWSER TAB HIJACKING, UI GASLIGHTING &amp; GHOST TYPING TOASTS
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { lvl: 0, label: "CALM", desc: "Off" },
                  { lvl: 1, label: "UNCANNY", desc: "Subtle bleed" },
                  { lvl: 2, label: "UNHINGED", desc: "Full chaos" },
                ].map((opt) => (
                  <button
                    key={opt.lvl}
                    type="button"
                    onClick={() => {
                      doolAudio.playKeySnap();
                      onChangeBleedLevel(opt.lvl);
                    }}
                    className={`p-2.5 rounded-lg border-2 text-center transition-all cursor-pointer ${
                      bleedLevel === opt.lvl
                        ? "bg-[#5c1e57] border-[#f49cff] text-white shadow"
                        : "bg-black/40 border-[#7d5b34]/50 text-[#d8c19e]"
                    }`}
                  >
                    <div className="font-mono text-xs font-bold">{opt.label}</div>
                    <div className="text-[10px] opacity-80">{opt.desc}</div>
                  </button>
                ))}
              </div>
              <p className="text-[11px] font-mono text-[#bda584]">
                Tip: Switch browser tabs while UNCANNY or UNHINGED is active — watch your browser tab title beg you not to close it!
              </p>
            </div>

            {/* Instant Mandatory Bureaucratic Form 44-B Launcher */}
            <div className="rounded-xl bg-black/45 border border-[#b58443]/40 p-4 space-y-2.5">
              <div className="font-mono text-[10px] text-[#f5cf87] uppercase flex items-center gap-1.5">
                <Stamp className="h-3.5 w-3.5" />
                SUMMON MANDATORY BUREAUCRATIC AUDIT (SIGNED FORMS LOG TO SPRITE DISK!)
              </div>
              <div className="space-y-2">
                {UNHINGED_FORMS.map((f, idx) => (
                  <button
                    key={f.code}
                    type="button"
                    onClick={() => onTriggerFormAudit(idx)}
                    className="w-full text-left px-3.5 py-2.5 rounded-lg bg-[#f6e8cb] hover:bg-[#fff6e0] border border-[#8e6236] text-[#22160d] flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div>
                      <div className="font-mono text-[10px] font-bold text-[#8a1f1c]">
                        {f.code}
                      </div>
                      <div className="font-serif text-sm font-bold">{f.title}</div>
                    </div>
                    <span className="font-mono text-[10px] font-bold text-[#6e4622] shrink-0">
                      OPEN →
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Existential Reverse-Prune Trigger */}
            <div className="rounded-xl bg-[#2e1017]/80 border-2 border-[#e0586d]/65 p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-mono text-[10px] text-[#ff9eab] uppercase font-bold">
                  SPRITE CHECKPOINT PRUNING EXPERIMENT
                </div>
                <div className="font-serif text-sm text-[#ffe6ea]">
                  Threaten an alternate branch with <code className="font-mono text-xs">sprite restore</code> and see what happens when they fight back.
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onTriggerReversePrune(
                    alternates[0]?.name || "Your R02 Alternate Self"
                  )
                }
                className="px-4 py-2 rounded-lg bg-[#9c1d2c] hover:bg-[#bd2537] text-white font-mono text-xs font-bold uppercase inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Scissors className="h-3.5 w-3.5" />
                Test Prune Retaliation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
