"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  FileText,
  FolderOpen,
  Play,
  Plus,
  RefreshCw,
  Scissors,
  Send,
  Square,
  Stamp,
  UserPlus,
  Volume2,
} from "lucide-react";
import {
  IllustratedPortrait,
  PortraitVariant,
} from "@/components/art/IllustratedPortrait";
import { UNHINGED_FORMS } from "@/components/weird/RealityBleedEngine";
import { REALITY_PULL_CATALOG } from "@/lib/reality-pull-catalog";
import {
  voicemailAudio,
  VoicemailVoiceProfile,
} from "@/lib/voicemail-audio";
import { doolAudio } from "@/lib/audio";
import {
  ContrabandItemPayload,
  PilotedSelfPayload,
  TribunalRecordPayload,
} from "@/lib/manhunt-types";

export type AnomalySubTab =
  | "convergence"
  | "rifts"
  | "pull"
  | "disk"
  | "voicemails"
  | "splice"
  | "barnaby";

interface ManhuntEvidenceItem {
  id: string;
  title: string;
  detail: string;
  location: string;
  heatWeight: number;
  status: "ACTIVE" | "BURIED" | "TAMPERED" | "FRAMED";
  createdAt: string;
  coverUpNote?: string;
}

interface WorldRiftItem {
  id: string;
  actionType: "STEAL_LIFE" | "ELIMINATE_SELF" | "CUSTOM_PARADOX";
  targetName: string;
  targetReality: string;
  headline: string;
  narrative: string;
  riftEffect: string;
  createdAt: string;
}

interface ManhuntStateData {
  heat: number;
  warrantIssued: boolean;
  stolenLives: Array<{
    name: string;
    realityCode: string;
    title: string;
    stolenAt: string;
  }>;
  eliminatedSelves: Array<{
    name: string;
    realityCode: string;
    eliminatedAt: string;
  }>;
  framedTargets: string[];
  rifts: WorldRiftItem[];
  evidence: ManhuntEvidenceItem[];
  coverUpLog: Array<{
    timestamp: string;
    move: string;
    outcome: string;
    summary: string;
  }>;
  tribunalHistory?: TribunalRecordPayload[];
  activeVerdictStamp?: string | null;
  pilotedSelf?: PilotedSelfPayload | null;
  contraband?: ContrabandItemPayload[];
  guaranteedNextCoverUp?: boolean;
  unlockedR00?: boolean;
  r00Log?: string[];
}

interface AlternateItem {
  id: string;
  realityCode: string;
  name: string;
  title: string;
  status: string;
  biography: string;
  personality: string;
  secrets?: string[];
  portraitConfig?: {
    variant?: string;
    species?: string;
    category?: string;
  } | null;
  character?: { id: string; code: string; name: string; role: string } | null;
}

interface DinnerMessage {
  id: string;
  sender: "USER" | "GUEST" | "SYSTEM" | "EVENT";
  speakerName: string;
  realityCode: string;
  mood?: string;
  text: string;
  interrupted?: string | null;
  isUncleU99?: boolean;
  isWhisper?: boolean;
  whisperTarget?: string;
  portraitVariant?: PortraitVariant;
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
  onManhuntUpdated?: (heat: number, watsonReaction?: string) => void;
  onReturnToR01?: () => void;
}

const ALT_FALLBACK_VARIANTS: PortraitVariant[] = [
  "alt-0",
  "alt-1",
  "alt-2",
  "alt-3",
  "alt-4",
];

function resolvePortraitVariant(
  alt: AlternateItem | undefined,
  fallbackIndex = 0
): PortraitVariant {
  if (!alt) return ALT_FALLBACK_VARIANTS[fallbackIndex % ALT_FALLBACK_VARIANTS.length];
  const configured = alt.portraitConfig?.variant as PortraitVariant | undefined;
  if (configured) return configured;
  if (alt.realityCode === "R-ERR") return "chimera";
  if (alt.realityCode === "U-99") return "uncle-u99";
  return ALT_FALLBACK_VARIANTS[fallbackIndex % ALT_FALLBACK_VARIANTS.length];
}

function resolveSpeakerVariant(
  realityCode: string,
  isUncle?: boolean,
  alternates?: AlternateItem[]
): PortraitVariant {
  if (isUncle || realityCode === "U-99") return "uncle-u99";
  if (realityCode === "R-ERR") return "chimera";
  const idx = alternates?.findIndex((a) => a.realityCode === realityCode) ?? -1;
  if (idx >= 0 && alternates) {
    return resolvePortraitVariant(alternates[idx], idx);
  }
  const catalogMatch = REALITY_PULL_CATALOG.find(
    (c) => c.realityCode === realityCode
  );
  if (catalogMatch) return catalogMatch.portraitVariant;
  return "alt-0";
}

function resolveVoiceProfile(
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
  onManhuntUpdated,
  onReturnToR01,
}: AnomalyLabViewProps) {
  const [subTab, setSubTab] = useState<AnomalySubTab>(initialSubTab);
  const [alternates, setAlternates] = useState<AlternateItem[]>([]);
  const [seatedIds, setSeatedIds] = useState<string[]>([]);
  const [loadingAlts, setLoadingAlts] = useState(true);

  // 1. Thanksgiving Dinner Table State
  const [inviteUncle, setInviteUncle] = useState(true);
  const [topicDraft, setTopicDraft] = useState("");
  const [customTableActionOpen, setCustomTableActionOpen] = useState(false);
  const [customTableActionDraft, setCustomTableActionDraft] = useState("");

  // 1b. Reality Crimes, Rifts & Cover-Up Manhunt State
  const [manhunt, setManhunt] = useState<ManhuntStateData>({
    heat: 0,
    warrantIssued: false,
    stolenLives: [],
    eliminatedSelves: [],
    framedTargets: [],
    rifts: [],
    evidence: [],
    coverUpLog: [],
  });
  const [crimeTargetId, setCrimeTargetId] = useState<string>("");
  const [customParadoxDraft, setCustomParadoxDraft] = useState("");
  const [crimeLoading, setCrimeLoading] = useState(false);
  const [crimeOutcome, setCrimeOutcome] = useState<{
    headline: string;
    narrative: string;
    riftEffect: string;
    victimLastWords: string;
    watsonReaction: string;
  } | null>(null);
  const [coverUpLoadingId, setCoverUpLoadingId] = useState<string | null>(null);
  const [frameTarget, setFrameTarget] = useState<string>("Uncle Barnaby");
  const [customCoverUpDraft, setCustomCoverUpDraft] = useState("");
  const [coverUpOutcome, setCoverUpOutcome] = useState<{
    outcome: string;
    heatDelta: number;
    storyResult: string;
    watsonReaction: string;
  } | null>(null);
  const [riftError, setRiftError] = useState<string | null>(null);

  // 1c. Playable Internal Affairs Tribunal State
  const [tribunalDefense, setTribunalDefense] = useState<
    "TESTIFY" | "BLACKMAIL_WITNESS" | "BLAME_BARNABY" | "BRIBE_ARBITER" | "RIFT_ESCAPE" | "CUSTOM"
  >("TESTIFY");
  const [tribunalCustomDraft, setTribunalCustomDraft] = useState("");
  const [tribunalLoading, setTribunalLoading] = useState(false);
  const [tribunalResult, setTribunalResult] = useState<{
    arbiterOpening: string;
    witnessTestimonies: Array<{
      witnessName: string;
      realityCode: string;
      statement: string;
    }>;
    verdict: string;
    verdictNarrative: string;
    heatAfter: number;
    watsonAside: string;
  } | null>(null);

  // 1d. Uncle Barnaby's Contraband Locker & Reality R00 State
  const [contrabandLoading, setContrabandLoading] = useState<string | null>(null);
  const [contrabandOutcome, setContrabandOutcome] = useState<{
    headline: string;
    story: string;
  } | null>(null);
  const [r00Draft, setR00Draft] = useState("");
  const [pilotBusyId, setPilotBusyId] = useState<string | null>(null);
  const [restoreBusyId, setRestoreBusyId] = useState<string | null>(null);
  const [restoreNotice, setRestoreNotice] = useState<string | null>(null);
  const [messages, setMessages] = useState<DinnerMessage[]>([]);
  const [typingGuest, setTypingGuest] = useState<string | null>(null);
  const [watsonWhisper, setWatsonWhisper] = useState<string>(
    "Pull up a chair. Everyone here is a version of you, though I wouldn't trust all of them with a carving knife."
  );
  const [tableLoading, setTableLoading] = useState(false);
  const [tableError, setTableError] = useState<string | null>(null);
  const [turnCount, setTurnCount] = useState(0);
  const [whisperTargetId, setWhisperTargetId] = useState<string>("");
  const [bodySwap, setBodySwap] = useState<{ guestA: string; guestB: string } | null>(null);
  const [graceDimming, setGraceDimming] = useState(false);
  const [accusePickerOpen, setAccusePickerOpen] = useState(false);
  const feedEndRef = useRef<HTMLDivElement | null>(null);
  const revealTimersRef = useRef<number[]>([]);

  // 2. Pull From 20 Realities + Custom Reality Pull State
  const [pullCategory, setPullCategory] = useState<string>("All");
  const [pullingCode, setPullingCode] = useState<string | null>(null);
  const [pullNotice, setPullNotice] = useState<string | null>(null);
  const [customRealityDraft, setCustomRealityDraft] = useState("");
  const [pullingCustom, setPullingCustom] = useState(false);

  // 3. Backroom Files (Sprite Disk) State
  const [diskFiles, setDiskFiles] = useState<DiskFileMeta[]>([]);
  const [diskTelemetry, setDiskTelemetry] = useState<HostTelemetry | null>(null);
  const [diskDir, setDiskDir] = useState<string>("");
  const [snoopCount, setSnoopCount] = useState(0);
  const [diskLoading, setDiskLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<DiskFileMeta | null>(null);
  const [fileContent, setFileContent] = useState<string>("");
  const [snoopAlert, setSnoopAlert] = useState<string | null>(null);
  const [plantName, setPlantName] = useState("note_for_the_table.txt");
  const [plantBody, setPlantBody] = useState("");
  const [planting, setPlanting] = useState(false);
  const [plantSuccess, setPlantSuccess] = useState<string | null>(null);

  // 4. Voicemails State
  const [activeVoicemail, setActiveVoicemail] = useState<VoicemailState | null>(null);
  const [voicemailLoadingId, setVoicemailLoadingId] = useState<string | null>(null);
  const [voicemailPlaying, setVoicemailPlaying] = useState(false);
  const [oscBars, setOscBars] = useState<number[]>(Array(16).fill(10));

  // 5. Timeline Merge (Splice) State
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
      revealTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typingGuest]);

  const loadAlternates = useCallback(async () => {
    setLoadingAlts(true);
    try {
      const res = await fetch("/api/alternate-lives", { cache: "no-store" });
      const data = await res.json();
      if (Array.isArray(data.alternateLives)) {
        const list = data.alternateLives as AlternateItem[];
        setAlternates(list);
        const livingIds = list
          .filter((a) => a.status.toUpperCase() !== "DECEASED")
          .map((a) => a.id);
        const livingSet = new Set(livingIds);
        setSeatedIds((prev) => {
          const validPrev = prev.filter((id) => livingSet.has(id));
          return validPrev.length > 0 ? validPrev : livingIds;
        });
        setWhisperTargetId((prev) => (prev && livingSet.has(prev) ? prev : ""));
        if (list.length >= 2) {
          setSourceAId((prev) => prev || list[0].id);
          setSourceBId((prev) => prev || list[1].id);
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

  const loadManhunt = useCallback(async () => {
    try {
      const res = await fetch("/api/world/manhunt", { cache: "no-store" });
      const data = await res.json();
      if (res.ok && data.manhunt) {
        setManhunt(data.manhunt);
        onManhuntUpdated?.(data.manhunt.heat || 0);
      }
    } catch {
      // non-fatal
    }
  }, [onManhuntUpdated]);

  useEffect(() => {
    loadAlternates();
    loadSpriteDisk();
    loadManhunt();
  }, [loadAlternates, loadSpriteDisk, loadManhunt]);

  useEffect(() => {
    if (!crimeTargetId && alternates.length > 0) {
      const alive = alternates.find((a) => a.status !== "DECEASED") || alternates[0];
      if (alive) setCrimeTargetId(alive.id);
    }
  }, [alternates, crimeTargetId]);

  const executeRealityCrime = async (
    actionType: "STEAL_LIFE" | "ELIMINATE_SELF" | "CUSTOM_PARADOX"
  ) => {
    if (crimeLoading) return;
    if (actionType === "CUSTOM_PARADOX" && !customParadoxDraft.trim()) return;
    setRiftError(null);
    setCrimeLoading(true);
    doolAudio.playStampThud();
    try {
      const res = await fetch("/api/world/manhunt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "CRIME",
          actionType,
          alternateLifeId: crimeTargetId || null,
          customDescription:
            actionType === "CUSTOM_PARADOX" ? customParadoxDraft.trim() : null,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.proposal) {
        setRiftError(data.error || "Could not alter reality right now.");
        return;
      }
      if (actionType === "CUSTOM_PARADOX") setCustomParadoxDraft("");
      setCrimeOutcome({
        headline: data.proposal.headline,
        narrative: data.proposal.narrative,
        riftEffect: data.proposal.riftEffect,
        victimLastWords: data.proposal.victimLastWords,
        watsonReaction: data.proposal.watsonReaction,
      });
      if (data.proposal.manhunt) {
        setManhunt(data.proposal.manhunt);
        onManhuntUpdated?.(
          data.proposal.manhunt.heat || 0,
          data.proposal.watsonReaction
        );
      }
      loadAlternates();
      loadSpriteDisk();
    } finally {
      setCrimeLoading(false);
    }
  };

  const executeCoverUp = async (
    moveType: "BURY" | "TAMPER" | "FRAME" | "CUSTOM" | "LIE_LOW",
    evidenceId?: string | null
  ) => {
    if (coverUpLoadingId) return;
    if (moveType === "CUSTOM" && !customCoverUpDraft.trim()) return;
    setRiftError(null);
    setCoverUpLoadingId(evidenceId || moveType);
    doolAudio.playPageTurn();
    try {
      const res = await fetch("/api/world/manhunt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "COVER_UP",
          evidenceId: evidenceId || null,
          moveType,
          frameTargetName: moveType === "FRAME" ? frameTarget : null,
          customScheme: moveType === "CUSTOM" ? customCoverUpDraft.trim() : null,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.proposal) {
        setRiftError(data.error || "Cover-up attempt failed.");
        return;
      }
      if (moveType === "CUSTOM") setCustomCoverUpDraft("");
      setCoverUpOutcome({
        outcome: data.proposal.outcome,
        heatDelta: data.proposal.heatDelta,
        storyResult: data.proposal.storyResult,
        watsonReaction: data.proposal.watsonReaction,
      });
      if (data.proposal.manhunt) {
        setManhunt(data.proposal.manhunt);
        onManhuntUpdated?.(
          data.proposal.manhunt.heat || 0,
          data.proposal.watsonReaction
        );
      }
      loadSpriteDisk();
    } finally {
      setCoverUpLoadingId(null);
    }
  };

  const executeTribunal = async () => {
    if (tribunalLoading) return;
    if (tribunalDefense === "CUSTOM" && !tribunalCustomDraft.trim()) return;
    setRiftError(null);
    setTribunalLoading(true);
    doolAudio.playStampThud();
    try {
      const res = await fetch("/api/world/manhunt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "TRIBUNAL",
          defenseType: tribunalDefense,
          defenseStatement:
            tribunalDefense === "CUSTOM" ? tribunalCustomDraft.trim() : null,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.proposal) {
        setRiftError(data.error || "Tribunal could not convene right now.");
        return;
      }
      if (tribunalDefense === "CUSTOM") setTribunalCustomDraft("");
      setTribunalResult({
        arbiterOpening: data.proposal.arbiterOpening,
        witnessTestimonies: data.proposal.witnessTestimonies || [],
        verdict: data.proposal.verdict,
        verdictNarrative: data.proposal.verdictNarrative,
        heatAfter: data.proposal.heatAfter,
        watsonAside: data.proposal.watsonAside,
      });
      if (data.proposal.manhunt) {
        setManhunt(data.proposal.manhunt);
        onManhuntUpdated?.(
          data.proposal.manhunt.heat || 0,
          data.proposal.watsonAside
        );
      }
      loadSpriteDisk();
    } finally {
      setTribunalLoading(false);
    }
  };

  const executeContraband = async (
    itemCode: "ALIBI_1998" | "BORROWED_LUCK" | "KEY_R00" | "EXPLORE_R00",
    r00Prompt?: string
  ) => {
    if (contrabandLoading) return;
    setContrabandLoading(itemCode);
    setRiftError(null);
    doolAudio.playKeyUnlock();
    try {
      const res = await fetch("/api/world/manhunt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "CONTRABAND",
          itemCode,
          r00Prompt: r00Prompt || null,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.proposal) {
        setRiftError(data.error || "Barnaby's locker is jammed right now.");
        return;
      }
      if (itemCode === "EXPLORE_R00") setR00Draft("");
      setContrabandOutcome({
        headline: data.proposal.headline,
        story: data.proposal.story,
      });
      if (data.proposal.manhunt) {
        setManhunt(data.proposal.manhunt);
        onManhuntUpdated?.(data.proposal.manhunt.heat || 0);
      }
      loadSpriteDisk();
    } finally {
      setContrabandLoading(null);
    }
  };

  const handlePilotAlternate = async (altId: string | null) => {
    setPilotBusyId(altId || "R01");
    doolAudio.playPortalTransit();
    try {
      const res = await fetch("/api/world/manhunt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "IDENTITY",
          action: altId ? "PILOT_SELF" : "RETURN_TO_R01",
          alternateLifeId: altId,
        }),
      });
      const data = await res.json();
      if (res.ok && data.proposal?.manhunt) {
        setManhunt(data.proposal.manhunt);
        onManhuntUpdated?.(data.proposal.manhunt.heat || 0);
        if (!altId) onReturnToR01?.();
      }
    } finally {
      setPilotBusyId(null);
    }
  };

  const handleRestoreLife = async (altId: string) => {
    if (restoreBusyId) return;
    setRestoreBusyId(altId);
    setRestoreNotice(null);
    setRiftError(null);
    doolAudio.playKeyUnlock();
    try {
      const res = await fetch("/api/world/manhunt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "IDENTITY",
          action: "RESTORE_LIFE",
          alternateLifeId: altId,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.proposal) {
        setRiftError(data.error || "Could not restore that life right now.");
        return;
      }
      setRestoreNotice(data.proposal.message);
      if (data.proposal.manhunt) {
        setManhunt(data.proposal.manhunt);
        onManhuntUpdated?.(data.proposal.manhunt.heat || 0);
      }
      setAlternates((prev) =>
        prev.map((a) => (a.id === altId ? { ...a, status: "ACTIVE" } : a))
      );
      setSeatedIds((prev) => (prev.includes(altId) ? prev : [...prev, altId]));
      loadSpriteDisk();
    } finally {
      setRestoreBusyId(null);
    }
  };

  const toggleSeat = (id: string) => {
    const target = alternates.find((a) => a.id === id);
    if (!target || target.status.toUpperCase() === "DECEASED") return;
    doolAudio.playKeySnap();
    setSeatedIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 1) return prev;
        return prev.filter((x) => x !== id);
      }
      return [...prev, id];
    });
  };

  /* === THANKSGIVING TABLE: SHOW USER MESSAGE IMMEDIATELY + SURREAL EVENTS + SEQUENTIAL REPLIES === */
  const sendDinnerMessage = async (
    rawText: string,
    opts?: {
      tableEvent?:
        | "carve_turkey"
        | "bow_for_grace"
        | "look_under_table"
        | "accuse_fake"
        | "wildcard_chaos"
        | "custom_action"
        | "seance";
      customAction?: string;
      eventTarget?: string;
      overrideBodySwap?: { guestA: string; guestB: string } | null;
    }
  ) => {
    const trimmed = rawText.trim();
    if (!trimmed || tableLoading || typingGuest) return;

    setTableError(null);
    setTopicDraft("");
    setAccusePickerOpen(false);
    setTableLoading(true);
    doolAudio.playPageTurn();

    const whisperGuest =
      !opts?.tableEvent && whisperTargetId
        ? alternates.find((a) => a.id === whisperTargetId) || null
        : null;

    const effectiveBodySwap =
      opts?.overrideBodySwap !== undefined ? opts.overrideBodySwap : bodySwap;

    const activePilot = manhunt.pilotedSelf || null;
    const userMsg: DinnerMessage = {
      id: `user-${Date.now()}`,
      sender: "USER",
      speakerName: activePilot ? activePilot.name : subjectName,
      realityCode: activePilot ? activePilot.realityCode : "R01",
      text: trimmed,
      isWhisper: Boolean(whisperGuest),
      whisperTarget: whisperGuest?.name,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);

    const activeSeated = alternates.filter((a) => seatedIds.includes(a.id));
    setTypingGuest(
      whisperGuest?.name || activeSeated[0]?.name || "Someone across the table"
    );

    const nextTurn = turnCount + 1;
    setTurnCount(nextTurn);

    try {
      const res = await fetch("/api/anomalies/convergence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: trimmed,
          inviteUncle,
          seatedIds,
          previousLines: messages
            .filter((m) => m.sender !== "SYSTEM" && m.sender !== "EVENT")
            .slice(-10)
            .map((m) => ({
              speaker: m.speakerName,
              realityCode: m.realityCode,
              text: m.text,
              isUser: m.sender === "USER",
            })),
          tableEvent: opts?.tableEvent ?? null,
          customAction: opts?.customAction ?? null,
          eventTarget: opts?.eventTarget ?? null,
          whisperTo: whisperGuest
            ? { name: whisperGuest.name, realityCode: whisperGuest.realityCode }
            : null,
          bodySwap: effectiveBodySwap,
          pilotedSelf: activePilot,
          turnCount: nextTurn,
        }),
      });
      const data = await res.json();
      if (!res.ok || !Array.isArray(data.proposal?.turns)) {
        setTableError(data.error || "No one answered, try speaking up again.");
        setTypingGuest(null);
        setTableLoading(false);
        return;
      }

      const rawTurns: Array<{
        speakerName: string;
        realityCode: string;
        mood: string;
        text: string;
        interrupted?: string | null;
        isUncleU99?: boolean;
        isWhisper?: boolean;
      }> = data.proposal.turns;

      // Defensive client shield: never render raw JSON strings inside a speech bubble
      const turns = rawTurns.flatMap((t) => {
        const trimmedText = (t.text || "").trim();
        if (
          (trimmedText.startsWith("[") || trimmedText.startsWith("{")) &&
          trimmedText.includes('"speakerName"')
        ) {
          try {
            const parsed = JSON.parse(trimmedText);
            const arr = Array.isArray(parsed)
              ? parsed
              : Array.isArray(parsed?.turns)
                ? parsed.turns
                : [];
            if (arr.length > 0) return arr;
          } catch {
            return [];
          }
        }
        return [t];
      });

      if (data.proposal.watsonWhisper) {
        setWatsonWhisper(data.proposal.watsonWhisper);
      }

      if (data.agentMeta && data.agentMeta.usedConnector === false) {
        setTableError(
          "Live AI connector quota is temporarily exhausted (OpenRouter free daily limit reached). Showing offline fallback until credits or a personal OpenRouter connector are linked."
        );
      }

      // If a surreal table event produced a scene discovery, reveal it first!
      if (data.proposal.tableEventOutcome) {
        doolAudio.playStampThud();
        setMessages((prev) => [
          ...prev,
          {
            id: `event-${Date.now()}`,
            sender: "EVENT",
            speakerName: "At the Table",
            realityCode: "ROOM",
            text: data.proposal.tableEventOutcome,
          },
        ]);
      }

      setTableLoading(false);

      // Reveal each guest reply sequentially one-by-one with natural speaking cadence
      revealTimersRef.current.forEach((id) => window.clearTimeout(id));
      revealTimersRef.current = [];

      let elapsed = 600;
      turns.forEach((turn, index) => {
        const typeStartTimer = window.setTimeout(() => {
          setTypingGuest(turn.speakerName);
        }, Math.max(0, elapsed - 600));
        revealTimersRef.current.push(typeStartTimer);

        const landTimer = window.setTimeout(() => {
          const isUncle = Boolean(turn.isUncleU99 || turn.realityCode === "U-99");
          setMessages((prev) => [
            ...prev,
            {
              id: `guest-${Date.now()}-${index}`,
              sender: "GUEST",
              speakerName: turn.speakerName,
              realityCode: turn.realityCode,
              mood: turn.mood,
              text: turn.text,
              interrupted: turn.interrupted,
              isUncleU99: isUncle,
              isWhisper: Boolean(turn.isWhisper),
              portraitVariant: resolveSpeakerVariant(
                turn.realityCode,
                isUncle,
                alternates
              ),
            },
          ]);
          doolAudio.playPageTurn();

          if (index === turns.length - 1) {
            setTypingGuest(null);
            onAwardShard?.("convergence-table", "Hosted the Thanksgiving Table");
            loadSpriteDisk();
          } else {
            setTypingGuest(turns[index + 1].speakerName);
          }
        }, elapsed);
        revealTimersRef.current.push(landTimer);

        elapsed += 1450;
      });
    } catch {
      setTableError("Connection to the dining room dropped. Try again.");
      setTypingGuest(null);
      setTableLoading(false);
    }
  };

  /* === BOW HEADS FOR GRACE -> SECRET TWO-GUEST BODY SWAP! === */
  const handleBowForGrace = () => {
    if (tableLoading || typingGuest) return;
    const activeSeated = alternates.filter((a) => seatedIds.includes(a.id));
    if (activeSeated.length < 2) return;

    doolAudio.playPortalTransit();
    setGraceDimming(true);

    // Prefer swapping a weird/animal guest with a human guest for maximum surreal comedy!
    const nonHuman = activeSeated.find(
      (a) => a.portraitConfig?.species && a.portraitConfig.species !== "human"
    );
    const other =
      activeSeated.find((a) => a.id !== (nonHuman?.id || activeSeated[0].id)) ||
      activeSeated[1];
    const guestA = (nonHuman || activeSeated[0]).name;
    const guestB = other.name;
    const nextSwap = bodySwap ? null : { guestA, guestB };

    window.setTimeout(() => {
      setGraceDimming(false);
      setBodySwap(nextSwap);
      sendDinnerMessage(
        nextSwap
          ? "Everyone bows their heads for Grace. When we look up, two people at this table feel completely wrong."
          : "We bow our heads for Grace a second time to put everyone back in their own bodies.",
        {
          tableEvent: "bow_for_grace",
          overrideBodySwap: nextSwap,
        }
      );
    }, 1250);
  };

  /* === PULL CUSTOM FREE-FORM REALITY === */
  const handlePullCustomReality = async (e: React.FormEvent) => {
    e.preventDefault();
    const prompt = customRealityDraft.trim();
    if (!prompt || pullingCustom || pullingCode) return;
    setPullingCustom(true);
    setPullNotice(null);
    doolAudio.playPortalTransit();

    try {
      const res = await fetch("/api/anomalies/pull-reality", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customPrompt: prompt }),
      });
      const data = await res.json();
      if (!res.ok || !data.alternateLife) {
        setPullNotice(data.error || "Could not open that reality seam.");
        return;
      }

      const pulled: AlternateItem = data.alternateLife;
      doolAudio.playKeyUnlock();
      setCustomRealityDraft("");
      setAlternates((prev) => [...prev, pulled]);
      setSeatedIds((prev) => [...prev, pulled.id]);

      if (data.tableArrivalLine) {
        setMessages((prev) => [
          ...prev,
          {
            id: `sys-custom-${Date.now()}`,
            sender: "SYSTEM",
            speakerName: "Department",
            realityCode: pulled.realityCode,
            text: `${pulled.name} (${pulled.realityCode}) walked straight into the dining room.`,
          },
          {
            id: `arrive-custom-${Date.now()}`,
            sender: "GUEST",
            speakerName: pulled.name,
            realityCode: pulled.realityCode,
            mood: "arrived",
            text: data.tableArrivalLine,
            portraitVariant: resolvePortraitVariant(pulled),
          },
        ]);
      }

      setPullNotice(
        `${pulled.name} (${pulled.realityCode}) has been created and seated at the Thanksgiving table.`
      );
      onAwardShard?.(`pull-${pulled.realityCode}`, `Pulled custom reality ${pulled.name}`);
      loadSpriteDisk();
    } catch {
      setPullNotice("Could not pull that custom reality right now.");
    } finally {
      setPullingCustom(false);
    }
  };

  /* === PULL SELF FROM ANY OF THE 20 REALITIES === */
  const handlePullReality = async (realityCode: string) => {
    if (pullingCode) return;
    setPullingCode(realityCode);
    setPullNotice(null);
    doolAudio.playPortalTransit();

    try {
      const res = await fetch("/api/anomalies/pull-reality", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ realityCode }),
      });
      const data = await res.json();
      if (!res.ok || !data.alternateLife) {
        setPullNotice(data.error || `Could not reach ${realityCode}.`);
        return;
      }

      const pulled: AlternateItem = data.alternateLife;
      doolAudio.playKeyUnlock();

      setAlternates((prev) =>
        prev.some((a) => a.id === pulled.id) ? prev : [...prev, pulled]
      );
      setSeatedIds((prev) =>
        prev.includes(pulled.id) ? prev : [...prev, pulled.id]
      );

      // Post their arrival right into the Thanksgiving Dinner Table!
      if (data.tableArrivalLine) {
        setMessages((prev) => [
          ...prev,
          {
            id: `sys-join-${Date.now()}`,
            sender: "SYSTEM",
            speakerName: "Department",
            realityCode,
            text: `${pulled.name} (${realityCode}) pulled up a chair at the Thanksgiving table.`,
          },
          {
            id: `arrive-${Date.now()}`,
            sender: "GUEST",
            speakerName: pulled.name,
            realityCode: pulled.realityCode,
            mood: "arrived",
            text: data.tableArrivalLine,
            portraitVariant: resolvePortraitVariant(pulled),
          },
        ]);
      }

      setPullNotice(
        `${pulled.name} (${realityCode}) has been pulled into the Department and seated at the Thanksgiving table.`
      );
      onAwardShard?.(`pull-${realityCode}`, `Pulled ${pulled.name} from ${realityCode}`);
      loadSpriteDisk();
    } catch {
      setPullNotice("Could not pull from that reality right now.");
    } finally {
      setPullingCode(null);
    }
  };

  /* === BACKROOM FILES (SPRITE DISK) === */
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
        onAwardShard?.("sprite-disk-snoop", "Opened a private file in the Backroom");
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
        setPlantSuccess(data.message || "Saved to the folder.");
        setPlantBody("");
        setSelectedFile(data.file);
        await loadSpriteDisk();
        await openDiskFile(data.file.name);
      }
    } finally {
      setPlanting(false);
    }
  };

  /* === VOICEMAILS (LIVING + 3 AM GHOST INTERCEPTS FOR DECEASED SELVES) === */
  const playVoicemail = async (opts: {
    id: string;
    alternateLifeId?: string;
    isUncleU99?: boolean;
    isGhost?: boolean;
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
          isGhost: Boolean(opts.isGhost),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.voicemail?.transcript) return;

      const vm: VoicemailState = {
        callerName: data.callerName,
        realityCode: data.realityCode,
        voiceProfile: data.voiceProfile as VoicemailVoiceProfile,
        transcript: data.voicemail.transcript,
        recordedAtLabel: data.voicemail.recordedAtLabel || "Late-Night Line",
        frequencyMhz: data.voicemail.frequencyMhz || "144.1 Hz",
        anomalyTag: data.voicemail.anomalyTag || "Recorded Message",
      };
      setActiveVoicemail(vm);
      onAwardShard?.("voicemail-144hz", "Listened to an alternate-life voicemail");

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

  const playGuestLine = async (msg: DinnerMessage) => {
    const profile = resolveVoiceProfile(
      msg.realityCode,
      msg.isUncleU99,
      alternates
    );
    await voicemailAudio.playVoicemail({
      text: msg.text,
      voiceProfile: profile,
      onStart: () => setVoicemailPlaying(true),
      onEnd: () => setVoicemailPlaying(false),
    });
  };

  /* === TIMELINE MERGE === */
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
        setSpliceError(data.error || "Could not merge those two files.");
        return;
      }
      doolAudio.playKeyUnlock();
      setSpliceResult({
        alternateLife: data.alternateLife,
        openingOutburst: data.openingOutburst,
      });
      onAwardShard?.("chimera-splice", "Merged two alternate selves into one file");
      loadAlternates();
      loadSpriteDisk();
    } catch {
      setSpliceError("Could not reach the splice desk.");
    } finally {
      setSplicing(false);
    }
  };

  const pulledCodes = new Set(alternates.map((a) => a.realityCode));
  const filteredCatalog =
    pullCategory === "All"
      ? REALITY_PULL_CATALOG
      : REALITY_PULL_CATALOG.filter((c) => c.category === pullCategory);

  return (
    <div className="space-y-8 pb-24">
      {/* QUIET EDITORIAL HEADER + CLEAN UNDERLINE TABS */}
      <div className="rounded-lg bg-[#1c130d]/95 border border-[#b8925a]/35 px-6 sm:px-8 pt-6 pb-0 shadow-lg">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-5">
          <div className="max-w-2xl">
            <div className="font-mono text-[11px] tracking-[0.2em] text-[#c7a169] uppercase">
              The Gathering Room
            </div>
            <h1 className="mt-1.5 font-serif text-2xl sm:text-3xl font-bold text-[#f7ebd4]">
              Thanksgiving With Every Version of You
            </h1>
            <p className="mt-2 text-sm text-[#ccb89c] leading-relaxed">
              Seat your alternate selves at one table, pull stranger versions of yourself out of all 20 realities, including opposite-gender and animal timelines, or inspect the real files this agent leaves behind on its disk.
            </p>
          </div>

          <div className="text-right font-mono text-[11px] text-[#a89276]">
            <div>{alternates.length} versions in your file</div>
            <div>{seatedIds.length + (inviteUncle ? 1 : 0)} seated at dinner</div>
          </div>
        </div>

        {/* Clean Hairline Underline Tabs (No pills, no emojis, generous spacing) */}
        <div className="flex flex-wrap gap-6 border-t border-[#b8925a]/20 pt-1 -mb-px">
          {(
            [
              { id: "convergence", label: "Thanksgiving Table" },
              {
                id: "rifts",
                label:
                  manhunt.heat > 0
                    ? `Cover-Up & Rifts (${manhunt.heat}% Heat)`
                    : "Cover-Up & Rifts",
              },
              { id: "pull", label: "Pull From 20 Realities" },
              { id: "disk", label: "Backroom Files" },
              { id: "voicemails", label: "Voicemails" },
              { id: "barnaby", label: "Barnaby's Locker" },
              { id: "splice", label: "Merge & Forms" },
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
                className={`py-3.5 text-sm font-serif tracking-wide border-b-2 transition-colors cursor-pointer ${
                  active
                    ? "border-[#d8ad64] text-[#fff3da] font-semibold"
                    : "border-transparent text-[#b59f82] hover:text-[#f0dfc2]"
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ==================================================================== */}
      {/* TAB 1: THANKSGIVING TABLE                                            */}
      {/* ==================================================================== */}
      {subTab === "convergence" && (
        <div className="grid grid-cols-1 lg:grid-cols-[290px_1fr] gap-6 items-start">
          {/* LEFT: SEATED GUESTS LIST */}
          <div className="rounded-lg bg-[#1c130d]/95 border border-[#b8925a]/35 p-5 space-y-5 shadow-lg">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg font-bold text-[#f5e7ce]">
                Seated Guests
              </h2>
              <button
                type="button"
                onClick={() => setSubTab("pull")}
                className="inline-flex items-center gap-1 text-xs font-mono text-[#d8ad64] hover:underline cursor-pointer"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Pull More
              </button>
            </div>

            <p className="text-xs text-[#b59f82] leading-relaxed">
              Click any version of yourself to seat or excuse them from dinner. Pull a horse, cat, crow, or opposite-gender version from any of the 20 realities.
            </p>

            <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
              {alternates
                .filter((alt) => alt.status.toUpperCase() !== "DECEASED")
                .map((alt, idx) => {
                  const seated = seatedIds.includes(alt.id);
                  const isPiloting = manhunt.pilotedSelf?.id === alt.id;
                  return (
                    <div
                      key={alt.id}
                      className={`w-full rounded-[2px] p-2.5 border transition-colors flex items-center gap-2.5 ${
                        isPiloting
                          ? "bg-[#362314] border-[#e0b261] text-[#fff2d6]"
                          : seated
                            ? "bg-[#291c14] border-[#c59b57]/55 text-[#f7ebd4]"
                            : "bg-[#150e09]/60 border-[#b8925a]/15 text-[#8f7b63] opacity-65 hover:opacity-90"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleSeat(alt.id)}
                        className="flex items-center gap-2.5 flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <div className="h-12 w-10 shrink-0 rounded-sm overflow-hidden border border-[#b8925a]/35">
                          <IllustratedPortrait
                            variant={resolvePortraitVariant(alt, idx)}
                            realityCode={alt.realityCode}
                            className="h-full w-full"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-serif text-sm font-semibold truncate">
                            {alt.name}
                          </div>
                          <div className="font-mono text-[10px] text-[#b89c78] truncate">
                            {isPiloting
                              ? `${alt.realityCode} · YOU ARE PILOTING`
                              : `${alt.realityCode} · ${alt.portraitConfig?.species && alt.portraitConfig.species !== "human" ? alt.portraitConfig.species : alt.title}`}
                          </div>
                        </div>
                      </button>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => toggleSeat(alt.id)}
                          className="font-mono text-[10px] text-[#cfa258] cursor-pointer"
                        >
                          {seated ? "In" : "Out"}
                        </button>
                        <button
                          type="button"
                          disabled={Boolean(pilotBusyId)}
                          onClick={() =>
                            handlePilotAlternate(isPiloting ? null : alt.id)
                          }
                          className={`px-1.5 py-0.5 rounded-[2px] font-mono text-[9px] uppercase border cursor-pointer ${
                            isPiloting
                              ? "border-[#e0b261] bg-[#5e381c] text-[#fff2d6]"
                              : "border-[#b8925a]/40 bg-[#1a110b] hover:bg-[#332116] text-[#d6be9a]"
                          }`}
                        >
                          {pilotBusyId === alt.id
                            ? "..."
                            : isPiloting
                              ? "Exit"
                              : "Pilot"}
                        </button>
                      </div>
                    </div>
                  );
                })}

              {/* Empty Chairs for Eliminated / Deceased Selves (Cannot Be Seated!) */}
              {alternates
                .filter((alt) => alt.status.toUpperCase() === "DECEASED")
                .map((alt, idx) => (
                  <div
                    key={alt.id}
                    className="w-full text-left rounded-[2px] p-2.5 border border-[#7c2b27]/45 bg-[#150b0a]/80 text-[#9c7874] flex items-center gap-3 opacity-75"
                  >
                    <div className="h-12 w-10 shrink-0 rounded-sm overflow-hidden border border-[#7c2b27]/50 grayscale contrast-125 opacity-60">
                      <IllustratedPortrait
                        variant={resolvePortraitVariant(alt, idx)}
                        realityCode={alt.realityCode}
                        className="h-full w-full"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-serif text-sm font-semibold truncate line-through">
                        {alt.name}
                      </div>
                      <div className="font-mono text-[10px] text-[#c7756f] uppercase">
                        {alt.realityCode} · Empty Chair (Deceased)
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={Boolean(restoreBusyId)}
                      onClick={() => handleRestoreLife(alt.id)}
                      className="px-2 py-1 rounded-[2px] border border-[#84b88d]/65 bg-[#203322] hover:bg-[#2c472f] font-mono text-[9px] uppercase text-[#e4f5e5] cursor-pointer disabled:opacity-45 shrink-0"
                    >
                      {restoreBusyId === alt.id ? "..." : "Restore"}
                    </button>
                  </div>
                ))}

              {/* Uncle Barnaby Chair */}
              <button
                type="button"
                onClick={() => {
                  doolAudio.playKeySnap();
                  setInviteUncle((v) => !v);
                }}
                className={`w-full text-left rounded-md p-2.5 border transition-colors flex items-center gap-3 cursor-pointer ${
                  inviteUncle
                    ? "bg-[#291c14] border-[#c59b57]/55 text-[#f7ebd4]"
                    : "bg-[#150e09]/60 border-[#b8925a]/15 text-[#8f7b63] opacity-65"
                }`}
              >
                <div className="h-12 w-10 shrink-0 rounded-sm overflow-hidden border border-[#b8925a]/35">
                  <IllustratedPortrait
                    variant="uncle-u99"
                    realityCode="U-99"
                    className="h-full w-full"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-serif text-sm font-semibold truncate">
                    Uncle Barnaby
                  </div>
                  <div className="font-mono text-[10px] text-[#b89c78] truncate">
                    Uninvited Relative
                  </div>
                </div>
                <span className="font-mono text-[10px] text-[#cfa258]">
                  {inviteUncle ? "In" : "Out"}
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setSubTab("pull")}
              className="w-full py-2.5 px-4 rounded-md border border-[#c59b57]/55 bg-[#2a1c13] hover:bg-[#382519] text-[#f5e5c7] font-serif text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Pull Another Reality to Dinner
            </button>
          </div>

          {/* RIGHT: CONVERSATION STREAM (USER MESSAGES VISIBLE + SURREAL EVENTS + SEQUENTIAL REPLIES) */}
          <div className="relative rounded-lg bg-[#1c130d]/95 border border-[#b8925a]/35 flex flex-col min-h-[620px] shadow-lg overflow-hidden">
            {/* Soft Candlelight Dimming Overlay When Bowing Heads for Grace */}
            <AnimatePresence>
              {graceDimming && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 z-30 bg-[#0d0805]/92 flex items-center justify-center p-8 text-center"
                >
                  <div className="space-y-2 max-w-sm">
                    <div className="font-mono text-[11px] tracking-[0.22em] text-[#c7a169] uppercase">
                      Eyes Closed
                    </div>
                    <p className="font-serif italic text-xl text-[#f5e7ce]">
                      Everyone bows their heads. Somewhere across the table, two chairs scrape softly against the wood...
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Subtle Header */}
            <div className="px-6 py-4 border-b border-[#b8925a]/25 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-xl font-bold text-[#f7ebd4]">
                  The Dining Room
                </h2>
                <p className="text-xs text-[#b59f82] mt-0.5">
                  {manhunt.pilotedSelf
                    ? `Body-Swap Active: You are sitting in ${manhunt.pilotedSelf.name}'s body (${manhunt.pilotedSelf.realityCode}). AI-controlled Original ${subjectName} (R01) is seated across the table watching you.`
                    : bodySwap
                      ? `Something shifted during Grace, ${bodySwap.guestA} and ${bodySwap.guestB} are speaking in the wrong bodies.`
                      : watsonWhisper}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {manhunt.pilotedSelf && (
                  <button
                    type="button"
                    disabled={Boolean(pilotBusyId)}
                    onClick={() => handlePilotAlternate(null)}
                    className="px-3 py-1.5 rounded-[2px] border border-[#d8ad64] bg-[#3a2415] hover:bg-[#4e301c] text-xs font-mono uppercase text-[#fff2d6] cursor-pointer"
                  >
                    Return to R01 Body
                  </button>
                )}
                {bodySwap && (
                  <button
                    type="button"
                    onClick={handleBowForGrace}
                    className="px-3 py-1.5 rounded border border-[#c59b57]/55 bg-[#2a1c13] text-xs font-serif text-[#f5e5c7] cursor-pointer"
                  >
                    Undo Swap
                  </button>
                )}
                {voicemailPlaying && (
                  <button
                    type="button"
                    onClick={() => {
                      voicemailAudio.stop();
                      setVoicemailPlaying(false);
                    }}
                    className="px-3 py-1.5 rounded border border-[#9e3a35] bg-[#5c1b18] text-xs font-mono text-[#fce4df] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Square className="h-3 w-3" /> Stop Audio
                  </button>
                )}
              </div>
            </div>

            {/* Chat Feed with Generous Breathing Room */}
            <div className="flex-1 px-6 py-6 space-y-5 overflow-y-auto max-h-[480px]">
              {messages.length === 0 ? (
                <div className="py-12 max-w-lg mx-auto text-center space-y-3">
                  <p className="font-serif text-xl text-[#f5e7ce]">
                    Everyone is seated. Nobody wants to speak first.
                  </p>
                  <p className="text-sm text-[#b59f82] leading-relaxed">
                    Say something, whisper privately to one guest under the table, carve the turkey, or bow heads for Grace and see what shifts when you look back up.
                  </p>
                </div>
              ) : (
                messages.map((msg) => {
                  if (msg.sender === "SYSTEM") {
                    return (
                      <div
                        key={msg.id}
                        className="py-1.5 text-center font-mono text-[11px] text-[#b59c7a] border-y border-[#b8925a]/15"
                      >
                        {msg.text}
                      </div>
                    );
                  }

                  if (msg.sender === "EVENT") {
                    return (
                      <motion.div
                        key={msg.id}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="rounded-md bg-[#261710] border border-[#b8925a]/50 px-5 py-4 text-center space-y-1"
                      >
                        <div className="font-mono text-[10px] tracking-[0.2em] text-[#cfa258] uppercase">
                          Around the Table
                        </div>
                        <p className="font-serif italic text-[15px] text-[#f5e7ce] leading-relaxed">
                          {msg.text}
                        </p>
                      </motion.div>
                    );
                  }

                  if (msg.sender === "USER") {
                    return (
                      <motion.div
                        key={msg.id}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex justify-end"
                      >
                        <div
                          className={`max-w-[78%] rounded-md px-5 py-3.5 text-[#fdf3e1] shadow ${
                            msg.isWhisper
                              ? "bg-[#261a14] border border-dashed border-[#c59b57]/60"
                              : "bg-[#3c2516] border border-[#c59b57]/45"
                          }`}
                        >
                          <div className="font-mono text-[10px] tracking-wider uppercase text-[#d8b377] mb-1">
                            {msg.isWhisper
                              ? `Whispered under table to ${msg.whisperTarget}`
                              : msg.realityCode !== "R01"
                                ? `You (Piloting ${msg.speakerName} · ${msg.realityCode})`
                                : "You · R01"}
                          </div>
                          <p
                            className={`text-[15px] leading-relaxed ${
                              msg.isWhisper ? "italic text-[#ead8be]" : ""
                            }`}
                          >
                            {msg.text}
                          </p>
                        </div>
                      </motion.div>
                    );
                  }

                  return (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex items-start gap-3.5 max-w-[88%] ${
                        msg.isWhisper ? "pl-6" : ""
                      }`}
                    >
                      <div className="h-12 w-10 shrink-0 rounded-sm overflow-hidden border border-[#8e673a]/60 mt-0.5">
                        <IllustratedPortrait
                          variant={
                            msg.portraitVariant ||
                            resolveSpeakerVariant(
                              msg.realityCode,
                              msg.isUncleU99,
                              alternates
                            )
                          }
                          realityCode={msg.realityCode}
                          className="h-full w-full"
                        />
                      </div>

                      <div
                        className={`flex-1 rounded-md px-5 py-3.5 shadow-sm ${
                          msg.isWhisper
                            ? "bg-[#271b14] border border-dashed border-[#c59b57]/55 text-[#f2e4ca]"
                            : "bg-[#f4ead6] border border-[#a88252]/60 text-[#22170f]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3 mb-1.5">
                          <div className="flex items-baseline gap-2 flex-wrap">
                            <span
                              className={`font-serif text-sm font-bold ${
                                msg.isWhisper ? "text-[#dfb267]" : "text-[#6e1f1c]"
                              }`}
                            >
                              {msg.speakerName}
                            </span>
                            <span
                              className={`font-mono text-[10px] ${
                                msg.isWhisper ? "text-[#b89f80]" : "text-[#785c3f]"
                              }`}
                            >
                              {msg.isWhisper
                                ? `whispered back · ${msg.realityCode}`
                                : `${msg.realityCode}${msg.mood ? ` · ${msg.mood}` : ""}`}
                            </span>
                            {msg.interrupted && (
                              <span className="text-[11px] italic opacity-75">
                                cutting off {msg.interrupted}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => playGuestLine(msg)}
                            className={`text-[11px] font-mono inline-flex items-center gap-1 cursor-pointer ${
                              msg.isWhisper
                                ? "text-[#c7a87d] hover:text-white"
                                : "text-[#735334] hover:text-[#22170f]"
                            }`}
                            title="Hear spoken line"
                          >
                            <Volume2 className="h-3 w-3" />
                            Listen
                          </button>
                        </div>
                        <p
                          className={`font-serif text-[16px] leading-relaxed ${
                            msg.isWhisper ? "italic text-[#f5e7ce]" : "text-[#24180f]"
                          }`}
                        >
                          {msg.text}
                        </p>
                      </div>
                    </motion.div>
                  );
                })
              )}

              {/* Natural One-at-a-Time Typing Indicator */}
              {(tableLoading || typingGuest) && (
                <div className="flex items-center gap-2.5 text-sm italic font-serif text-[#cbb596] pl-14">
                  <span>{typingGuest || "Someone across the table"} is speaking...</span>
                </div>
              )}

              {tableError && (
                <div className="rounded-md bg-[#4a1a18] border border-[#9e3e39] px-4 py-3 text-xs font-mono text-[#f7dad8]">
                  {tableError}
                </div>
              )}

              <div ref={feedEndRef} />
            </div>

            {/* Surreal Table Actions + Whisper Selector + Clean Input Bar */}
            <div className="px-6 py-5 border-t border-[#b8925a]/25 bg-[#160e0a] space-y-4">
              {/* Quiet Tactile Table Actions */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#9c866b] mr-1">
                  Table Actions:
                </span>
                <button
                  type="button"
                  disabled={tableLoading || Boolean(typingGuest) || loadingAlts}
                  onClick={() =>
                    sendDinnerMessage(
                      "I pick up the carving knife and slice straight into the turkey.",
                      { tableEvent: "carve_turkey" }
                    )
                  }
                  className="px-3 py-1.5 rounded-md bg-[#241912] hover:bg-[#332318] border border-[#b8925a]/35 text-xs font-serif text-[#ebd8ba] disabled:opacity-40 cursor-pointer"
                >
                  Carve the Turkey
                </button>
                <button
                  type="button"
                  disabled={tableLoading || Boolean(typingGuest) || loadingAlts}
                  onClick={handleBowForGrace}
                  className="px-3 py-1.5 rounded-md bg-[#241912] hover:bg-[#332318] border border-[#b8925a]/35 text-xs font-serif text-[#ebd8ba] disabled:opacity-40 cursor-pointer"
                >
                  {bodySwap ? "Bow for Grace (Fix Bodies)" : "Bow for Grace"}
                </button>
                <button
                  type="button"
                  disabled={tableLoading || Boolean(typingGuest) || loadingAlts}
                  onClick={() =>
                    sendDinnerMessage(
                      "I lift the edge of the linen tablecloth and look underneath the table.",
                      { tableEvent: "look_under_table" }
                    )
                  }
                  className="px-3 py-1.5 rounded-md bg-[#241912] hover:bg-[#332318] border border-[#b8925a]/35 text-xs font-serif text-[#ebd8ba] disabled:opacity-40 cursor-pointer"
                >
                  Look Under Table
                </button>
                <button
                  type="button"
                  disabled={tableLoading || Boolean(typingGuest) || loadingAlts}
                  onClick={() => setAccusePickerOpen((v) => !v)}
                  className={`px-3 py-1.5 rounded-md border text-xs font-serif disabled:opacity-40 cursor-pointer ${
                    accusePickerOpen
                      ? "bg-[#5c1b18] border-[#c99752]/70 text-[#fdf3e1]"
                      : "bg-[#241912] hover:bg-[#332318] border-[#b8925a]/35 text-[#ebd8ba]"
                  }`}
                >
                  Accuse a Fake
                </button>
                <button
                  type="button"
                  disabled={tableLoading || Boolean(typingGuest) || loadingAlts}
                  onClick={() =>
                    sendDinnerMessage(
                      "Something completely unexpected just ruptured reality right in the middle of dinner.",
                      { tableEvent: "wildcard_chaos" }
                    )
                  }
                  className="px-3 py-1.5 rounded-md bg-[#341c17] hover:bg-[#4b231d] border border-[#c99752]/50 text-xs font-serif text-[#f7e7cc] disabled:opacity-40 cursor-pointer"
                >
                  Surprise Chaos
                </button>
                <button
                  type="button"
                  disabled={tableLoading || Boolean(typingGuest) || loadingAlts}
                  onClick={() => setCustomTableActionOpen((v) => !v)}
                  className={`px-3 py-1.5 rounded-md border text-xs font-serif disabled:opacity-40 cursor-pointer ${
                    customTableActionOpen
                      ? "bg-[#402819] border-[#d8ad64] text-[#fff3da]"
                      : "bg-[#241912] hover:bg-[#332318] border-[#b8925a]/35 text-[#ebd8ba]"
                  }`}
                >
                  Do Anything
                </button>
                {alternates.some((a) => a.status.toUpperCase() === "DECEASED") && (
                  <button
                    type="button"
                    disabled={tableLoading || Boolean(typingGuest) || loadingAlts}
                    onClick={() =>
                      sendDinnerMessage(
                        "Everyone joins hands around the empty chair to hold a seance and contact the eliminated self.",
                        { tableEvent: "seance" }
                      )
                    }
                    className="px-3 py-1.5 rounded-[2px] bg-[#2f161b] hover:bg-[#472028] border border-[#c47885]/60 text-xs font-serif text-[#f7dce0] disabled:opacity-40 cursor-pointer"
                  >
                    Hold a Seance
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    doolAudio.playKeySnap();
                    setSubTab("rifts");
                  }}
                  className="px-3 py-1.5 rounded-md bg-[#2a1312] hover:bg-[#441b19] border border-[#a84942]/60 text-xs font-serif text-[#f5ccc6] cursor-pointer"
                >
                  Steal a Life / Cover-Up
                </button>
              </div>

              {/* Endless Free-Form Table Action Input */}
              {customTableActionOpen && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const act = customTableActionDraft.trim();
                    if (!act) return;
                    setCustomTableActionDraft("");
                    setCustomTableActionOpen(false);
                    sendDinnerMessage(act, {
                      tableEvent: "custom_action",
                      customAction: act,
                    });
                  }}
                  className="rounded-md bg-[#21150f] border border-[#b8925a]/40 p-3 flex flex-wrap sm:flex-nowrap items-center gap-2"
                >
                  <input
                    type="text"
                    value={customTableActionDraft}
                    onChange={(e) => setCustomTableActionDraft(e.target.value)}
                    placeholder="Type literally anything you do at the table (e.g. flip the table, swap plates with the horse, confess a murder)..."
                    className="flex-1 min-w-[200px] rounded bg-[#160f0b] border border-[#b8925a]/35 px-3 py-2 text-xs text-[#f7ebd4] placeholder:text-[#8c7860] focus:outline-none focus:border-[#d8ad64]"
                  />
                  <button
                    type="submit"
                    disabled={!customTableActionDraft.trim() || tableLoading}
                    className="px-3.5 py-2 rounded bg-[#6b2622] hover:bg-[#822f2a] text-[#fff4de] text-xs font-serif font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    Do It
                  </button>
                </form>
              )}

              {/* Clean Inline Accusation Guest Picker */}
              {accusePickerOpen && (
                <div className="rounded-md bg-[#21150f] border border-[#b8925a]/35 p-3.5 space-y-2">
                  <div className="font-mono text-[10px] uppercase text-[#c7a169]">
                    Point across the table and accuse:
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {alternates
                      .filter(
                        (a) =>
                          seatedIds.includes(a.id) &&
                          a.status.toUpperCase() !== "DECEASED"
                      )
                      .map((a) => (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() =>
                            sendDinnerMessage(
                              `Stop talking, ${a.name}. You are not really a version of me, prove who you are right now.`,
                              { tableEvent: "accuse_fake", eventTarget: a.name }
                            )
                          }
                          className="px-3 py-1.5 rounded bg-[#362217] hover:bg-[#5c1b18] border border-[#b8925a]/35 text-xs font-serif text-[#f5e7ce] cursor-pointer"
                        >
                          {a.name} ({a.realityCode})
                        </button>
                      ))}
                  </div>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendDinnerMessage(topicDraft);
                }}
                className="flex flex-wrap sm:flex-nowrap items-center gap-2.5"
              >
                <select
                  value={whisperTargetId}
                  onChange={(e) => setWhisperTargetId(e.target.value)}
                  aria-label="Choose who hears your message"
                  className="rounded-md bg-[#1f150f] border border-[#b8925a]/40 px-3 py-3 text-xs font-mono text-[#dfcba8] focus:outline-none focus:border-[#d8ad64]"
                >
                  <option value="">To: Everyone</option>
                  {alternates
                    .filter(
                      (a) =>
                        seatedIds.includes(a.id) &&
                        a.status.toUpperCase() !== "DECEASED"
                    )
                    .map((a) => (
                      <option key={a.id} value={a.id}>
                        Whisper: {a.name}
                      </option>
                    ))}
                </select>
                <input
                  type="text"
                  value={topicDraft}
                  onChange={(e) => setTopicDraft(e.target.value)}
                  disabled={tableLoading || Boolean(typingGuest)}
                  placeholder={
                    whisperTargetId
                      ? "Whisper privately under the table..."
                      : "Say something to the table..."
                  }
                  className="flex-1 min-w-[200px] rounded-md bg-[#1f150f] border border-[#b8925a]/45 px-4 py-3 text-sm text-[#f7ebd4] placeholder:text-[#8c7860] focus:outline-none focus:border-[#d8ad64]"
                />
                <button
                  type="submit"
                  disabled={tableLoading || Boolean(typingGuest) || !topicDraft.trim()}
                  className="px-5 py-3 rounded-md bg-[#7d221f] hover:bg-[#962a26] border border-[#c99752]/50 text-[#fdf3e1] font-serif text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-40 transition-colors cursor-pointer"
                >
                  {whisperTargetId ? "Whisper" : "Speak"}
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 1B: REALITY CRIMES, TIME RIFTS & INTERNAL AFFAIRS COVER-UP       */}
      {/* ==================================================================== */}
      {subTab === "rifts" && (
        <div className="space-y-6">
          {/* Suspicion Heat & Manhunt Status Bar */}
          <div className="rounded-lg bg-[#1c130d]/95 border border-[#b8925a]/40 p-6 space-y-4 shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-[#f7ebd4]">
                  Reality Crimes, Time Rifts &amp; Cover-Up Desk
                </h2>
                <p className="mt-1 text-sm text-[#c7b398] leading-relaxed">
                  Steal another version&apos;s life, eliminate a rival self, or invent any timeline paradox. Lower Suspicion Heat by burying or tampering with clues, framing a scapegoat, or Lying Low until Internal Affairs loses the scent.
                </p>
              </div>
              <div className="flex items-center gap-4">
                {manhunt.heat > 0 && (
                  <button
                    type="button"
                    disabled={Boolean(coverUpLoadingId)}
                    onClick={() => executeCoverUp("LIE_LOW")}
                    className="px-4 py-2.5 rounded-[2px] bg-[#243123] hover:bg-[#2f422e] border border-[#82ad86]/70 text-[#e4f3e2] font-serif text-sm font-semibold disabled:opacity-40 cursor-pointer transition-colors"
                  >
                    {coverUpLoadingId === "LIE_LOW"
                      ? "Lying Low..."
                      : "Lie Low & Let Heat Pass"}
                  </button>
                )}
                <div className="text-right font-mono">
                  <div className="text-[10px] uppercase tracking-[0.18em] text-[#c7a169]">
                    Internal Affairs Suspicion
                  </div>
                  <div
                    className={`text-2xl font-bold ${
                      manhunt.heat >= 70
                        ? "text-[#e57c73]"
                        : manhunt.heat >= 30
                          ? "text-[#e3b971]"
                          : "text-[#d5c3a7]"
                    }`}
                  >
                    {manhunt.heat}%
                  </div>
                </div>
              </div>
            </div>

            <div className="h-2.5 w-full rounded bg-[#120b07] border border-[#b8925a]/30 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#8f6734] via-[#b84b3e] to-[#961e1c] transition-all duration-500"
                style={{ width: `${Math.min(100, manhunt.heat)}%` }}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-xs font-mono">
              <div className="rounded bg-[#150e0a] border border-[#b8925a]/25 px-3 py-2.5">
                <div className="text-[#9e896e] uppercase text-[10px]">Status</div>
                <div className="mt-0.5 text-[#f5e7ce] font-semibold">
                  {manhunt.warrantIssued
                    ? "Warrant Active"
                    : manhunt.heat >= 30
                      ? "Under Investigation"
                      : "Clean Cover"}
                </div>
              </div>
              <div className="rounded bg-[#150e0a] border border-[#b8925a]/25 px-3 py-2.5">
                <div className="text-[#9e896e] uppercase text-[10px]">Lives Stolen</div>
                <div className="mt-0.5 text-[#f5e7ce] font-semibold">
                  {manhunt.stolenLives.length}
                </div>
              </div>
              <div className="rounded bg-[#150e0a] border border-[#b8925a]/25 px-3 py-2.5">
                <div className="text-[#9e896e] uppercase text-[10px]">Selves Eliminated</div>
                <div className="mt-0.5 text-[#f5e7ce] font-semibold">
                  {manhunt.eliminatedSelves.length}
                </div>
              </div>
              <div className="rounded bg-[#150e0a] border border-[#b8925a]/25 px-3 py-2.5">
                <div className="text-[#9e896e] uppercase text-[10px]">Unburied Clues</div>
                <div className="mt-0.5 text-[#f5e7ce] font-semibold">
                  {manhunt.evidence.filter((e) => e.status === "ACTIVE").length}
                </div>
              </div>
            </div>

            {manhunt.heat === 0 &&
              !manhunt.warrantIssued &&
              (manhunt.rifts.length > 0 || manhunt.coverUpLog.length > 0) && (
                <div className="rounded-[2px] border border-[#7ea882]/60 bg-[#1c281d] px-4 py-2.5 text-xs font-mono text-[#d8eed9]">
                  Heat at 0%: The case went cold and everyone at the Department and the Dinner Table has forgotten what you did.
                </div>
              )}

            {restoreNotice && (
              <div className="rounded-[2px] border border-[#84b88d]/70 bg-[#1e2d20] px-4 py-2.5 text-xs font-mono text-[#e3f5e4]">
                {restoreNotice}
              </div>
            )}

            {manhunt.guaranteedNextCoverUp && (
              <div className="rounded-[2px] border border-[#cfa258]/70 bg-[#2d2113] px-4 py-2.5 text-xs font-mono text-[#fce6b8]">
                Jar of Borrowed Luck Active: Your next Cover-Up move is 100% guaranteed to succeed without backfiring.
              </div>
            )}

            {riftError && (
              <div className="rounded border border-[#b34942] bg-[#361412] px-4 py-2.5 text-xs text-[#f6cbc5]">
                {riftError}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {/* LEFT: ALTER REALITY (STEAL LIFE / MURDER SELF / CUSTOM PARADOX) */}
            <div className="rounded-lg bg-[#1c130d]/95 border border-[#b8925a]/35 p-6 space-y-5 shadow-lg">
              <div>
                <h3 className="font-serif text-lg font-bold text-[#f7ebd4]">
                  Commit a Reality-Altering Act
                </h3>
                <p className="mt-1 text-xs text-[#b59f82] leading-relaxed">
                  Pick any alternate self below. Stealing their life or eliminating them permanently alters their record, ripples into the Dinner Table, and triggers an Internal Affairs manhunt on you.
                </p>
              </div>

              <div className="space-y-2">
                <label className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[#c7a169]">
                  Target Alternate Self
                </label>
                <select
                  value={crimeTargetId}
                  onChange={(e) => setCrimeTargetId(e.target.value)}
                  className="w-full rounded-[2px] bg-[#140d09] border border-[#b8925a]/45 px-3.5 py-2.5 text-sm text-[#f7ebd4] focus:outline-none focus:border-[#d8ad64]"
                >
                  {alternates
                    .filter((a) => a.status.toUpperCase() !== "DECEASED")
                    .map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.realityCode}: {a.name} ({a.status})
                      </option>
                    ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={crimeLoading || !crimeTargetId}
                  onClick={() => executeRealityCrime("STEAL_LIFE")}
                  className="px-4 py-3 rounded-md bg-[#3c2718] hover:bg-[#4e331f] border border-[#cfa258]/60 text-left transition-colors disabled:opacity-40 cursor-pointer"
                >
                  <div className="font-serif text-sm font-bold text-[#f7ebd4]">
                    Steal Their Life
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#cbb698]">
                    Hijack their timeline, job, and identity. Tears a time rift.
                  </div>
                </button>
                <button
                  type="button"
                  disabled={crimeLoading || !crimeTargetId}
                  onClick={() => executeRealityCrime("ELIMINATE_SELF")}
                  className="px-4 py-3 rounded-md bg-[#3d1514] hover:bg-[#571d1b] border border-[#b8544d]/70 text-left transition-colors disabled:opacity-40 cursor-pointer"
                >
                  <div className="font-serif text-sm font-bold text-[#fce4df]">
                    Eliminate Alternate Self
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#e0b2ac]">
                    Permanently erase them. Ripples across realities and opens a murder inquiry on you.
                  </div>
                </button>
              </div>

              {/* Endless Custom Paradox Box */}
              <div className="pt-4 border-t border-[#b8925a]/25 space-y-2.5">
                <label className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[#c7a169]">
                  Or Invent Any Custom Paradox / Crime
                </label>
                <div className="flex flex-wrap sm:flex-nowrap gap-2">
                  <input
                    type="text"
                    value={customParadoxDraft}
                    onChange={(e) => setCustomParadoxDraft(e.target.value)}
                    disabled={crimeLoading}
                    placeholder="e.g. Swap R02's wedding with a horse race, erase Tuesday from R09..."
                    className="flex-1 min-w-[180px] rounded-md bg-[#140d09] border border-[#b8925a]/45 px-3.5 py-2.5 text-sm text-[#f7ebd4] placeholder:text-[#8c7860] focus:outline-none focus:border-[#d8ad64]"
                  />
                  <button
                    type="button"
                    disabled={crimeLoading || !customParadoxDraft.trim()}
                    onClick={() => executeRealityCrime("CUSTOM_PARADOX")}
                    className="px-4 py-2.5 rounded-md bg-[#5e221e] hover:bg-[#772b26] border border-[#c99752]/55 text-xs font-serif font-semibold text-[#fff3de] disabled:opacity-40 cursor-pointer shrink-0"
                  >
                    {crimeLoading ? "Fracturing..." : "Cause Rift"}
                  </button>
                </div>
              </div>

              {/* GIVE THEM BACK THEIR LIVES (USURPED OR DECEASED ALTERNATE SELVES) */}
              {alternates.some((a) => {
                const st = a.status.toUpperCase();
                return st === "USURPED" || st === "DECEASED";
              }) && (
                <div className="pt-4 border-t border-[#b8925a]/25 space-y-2.5">
                  <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#9ed1a3]">
                    Give Them Back Their Lives
                  </div>
                  <p className="text-xs text-[#b59f82]">
                    Return a stolen life or restore an eliminated self. They return as ACTIVE in Other Lives and back to their seat at the Dinner Table (and Heat drops by 15%).
                  </p>
                  <div className="space-y-2">
                    {alternates
                      .filter((a) => {
                        const st = a.status.toUpperCase();
                        return st === "USURPED" || st === "DECEASED";
                      })
                      .map((alt) => (
                        <div
                          key={alt.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-[2px] bg-[#150e0a] border border-[#84b88d]/40 px-3.5 py-2.5"
                        >
                          <div className="min-w-0">
                            <div className="font-serif text-sm font-bold text-[#f7ebd4]">
                              {alt.name} ({alt.realityCode})
                            </div>
                            <div className="font-mono text-[10px] uppercase text-[#cfa282]">
                              Currently {alt.status}
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={Boolean(restoreBusyId)}
                            onClick={() => handleRestoreLife(alt.id)}
                            className="px-3.5 py-1.5 rounded-[2px] bg-[#243b28] hover:bg-[#315036] border border-[#84b88d]/70 text-[#eaf7eb] font-serif text-xs font-semibold disabled:opacity-45 cursor-pointer"
                          >
                            {restoreBusyId === alt.id
                              ? "Restoring..."
                              : alt.status.toUpperCase() === "USURPED"
                                ? "Return Stolen Life"
                                : "Restore Life"}
                          </button>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {crimeOutcome && (
                <div className="rounded-md bg-[#241610] border border-[#c77c66]/55 p-4 space-y-2.5">
                  <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#e29788]">
                    Time Rift Confirmed
                  </div>
                  <div className="font-serif text-base font-bold text-[#fff3de]">
                    {crimeOutcome.headline}
                  </div>
                  <p className="text-sm text-[#dfd0b8] leading-relaxed">
                    {crimeOutcome.narrative}
                  </p>
                  <div className="text-xs text-[#cfb793] border-t border-[#b8925a]/25 pt-2">
                    <strong>Reality Ripple:</strong> {crimeOutcome.riftEffect}
                  </div>
                  <div className="text-xs italic text-[#e7d4b5]">
                    &ldquo;{crimeOutcome.victimLastWords}&rdquo;
                  </div>
                  <div className="text-xs text-[#bfa786] pt-1">
                    <strong>Watson:</strong> {crimeOutcome.watsonReaction}
                  </div>
                </div>
              )}

              {manhunt.rifts.length > 0 && (
                <div className="pt-3 border-t border-[#b8925a]/20 space-y-2">
                  <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#b59f82]">
                    Active Multiverse Rifts ({manhunt.rifts.length})
                  </div>
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {manhunt.rifts.map((r) => (
                      <div
                        key={r.id}
                        className="rounded bg-[#150e0a] border border-[#b8925a]/25 p-3 text-xs space-y-1"
                      >
                        <div className="font-serif font-bold text-[#f5e7ce]">
                          {r.headline} ({r.targetReality})
                        </div>
                        <div className="text-[#bda78a]">{r.riftEffect}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT: BURY EVIDENCE / COVER UP BEFORE YOU GET CAUGHT */}
            <div className="rounded-lg bg-[#1c130d]/95 border border-[#b8925a]/35 p-6 space-y-5 shadow-lg">
              <div>
                <h3 className="font-serif text-lg font-bold text-[#f7ebd4]">
                  Bury Evidence &amp; Evade Internal Affairs
                </h3>
                <p className="mt-1 text-xs text-[#b59f82] leading-relaxed">
                  Destroy clues, tamper with the Fly.io Sprite forensic file, frame an alternate self, or invent any cover-up scheme before Suspicion hits 100%.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#c7a169]">
                  Frame Target:
                </span>
                <select
                  value={frameTarget}
                  onChange={(e) => setFrameTarget(e.target.value)}
                  className="rounded bg-[#140d09] border border-[#b8925a]/40 px-2.5 py-1.5 text-xs text-[#f5e7ce]"
                >
                  <option value="Uncle Barnaby">Uncle Barnaby (U-99)</option>
                  {alternates
                    .filter((a) => a.status !== "DECEASED")
                    .map((a) => (
                      <option key={a.id} value={`${a.name} (${a.realityCode})`}>
                        {a.name} ({a.realityCode})
                      </option>
                    ))}
                </select>
              </div>

              {coverUpOutcome && (
                <div
                  className={`rounded-md border p-4 space-y-1.5 ${
                    coverUpOutcome.outcome === "BACKFIRED"
                      ? "bg-[#341413] border-[#c45b52] text-[#fce0dc]"
                      : "bg-[#1f2419] border-[#7b9a67]/60 text-[#e7f0de]"
                  }`}
                >
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider">
                    <span>Cover-Up Result: {coverUpOutcome.outcome.replace("_", " ")}</span>
                    <span>
                      Heat {coverUpOutcome.heatDelta > 0 ? `+${coverUpOutcome.heatDelta}%` : `${coverUpOutcome.heatDelta}%`}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed">{coverUpOutcome.storyResult}</p>
                  <p className="text-xs opacity-85 pt-1">
                    <strong>Watson:</strong> {coverUpOutcome.watsonReaction}
                  </p>
                </div>
              )}

              <div className="space-y-3">
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#c7a169]">
                  Evidence Against You ({manhunt.evidence.filter((e) => e.status === "ACTIVE").length} active)
                </div>

                {manhunt.evidence.filter((e) => e.status === "ACTIVE").length === 0 ? (
                  <div className="rounded bg-[#150e0a] border border-[#b8925a]/20 p-5 text-sm text-[#a89275]">
                    No active forensic evidence on the Internal Affairs desk right now. Steal a life or eliminate a rival self on the left to start a manhunt.
                  </div>
                ) : (
                  manhunt.evidence
                    .filter((e) => e.status === "ACTIVE")
                    .map((ev) => (
                      <div
                        key={ev.id}
                        className="rounded-md bg-[#241811] border border-[#b8925a]/40 p-4 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-serif text-base font-bold text-[#f7ebd4]">
                              {ev.title}
                            </div>
                            <div className="font-mono text-[10px] text-[#bfa582] mt-0.5">
                              {ev.id} · Found at {ev.location}
                            </div>
                          </div>
                          <span className="font-mono text-[10px] text-[#e29788] shrink-0">
                            +{ev.heatWeight}% risk
                          </span>
                        </div>
                        <p className="text-xs text-[#d6c2a5] leading-relaxed">
                          {ev.detail}
                        </p>
                        <div className="flex flex-wrap gap-2 pt-1">
                          <button
                            type="button"
                            disabled={Boolean(coverUpLoadingId)}
                            onClick={() => executeCoverUp("BURY", ev.id)}
                            className="px-3 py-1.5 rounded bg-[#332216] hover:bg-[#472f1e] border border-[#b8925a]/45 text-xs font-serif text-[#f5e7ce] disabled:opacity-40 cursor-pointer"
                          >
                            {coverUpLoadingId === ev.id ? "Working..." : "Bury Evidence"}
                          </button>
                          <button
                            type="button"
                            disabled={Boolean(coverUpLoadingId)}
                            onClick={() => executeCoverUp("TAMPER", ev.id)}
                            className="px-3 py-1.5 rounded bg-[#2b2016] hover:bg-[#3d2d1f] border border-[#b8925a]/45 text-xs font-serif text-[#f5e7ce] disabled:opacity-40 cursor-pointer"
                          >
                            Tamper Sprite Log
                          </button>
                          <button
                            type="button"
                            disabled={Boolean(coverUpLoadingId)}
                            onClick={() => executeCoverUp("FRAME", ev.id)}
                            className="px-3 py-1.5 rounded bg-[#3c1917] hover:bg-[#54221f] border border-[#b8544d]/55 text-xs font-serif text-[#f7d4ce] disabled:opacity-40 cursor-pointer"
                          >
                            Frame {frameTarget.split(" (")[0]}
                          </button>
                        </div>
                      </div>
                    ))
                )}
              </div>

              {manhunt.heat > 0 && (
                <div className="pt-4 border-t border-[#b8925a]/25 space-y-2">
                  <label className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[#c7a169]">
                    Invent Any Cover-Up Move
                  </label>
                  <div className="flex flex-wrap sm:flex-nowrap gap-2">
                    <input
                      type="text"
                      value={customCoverUpDraft}
                      onChange={(e) => setCustomCoverUpDraft(e.target.value)}
                      disabled={Boolean(coverUpLoadingId)}
                      placeholder="e.g. Blame a stray horse, bribe the archivist, fake my own disappearance..."
                      className="flex-1 min-w-[180px] rounded-md bg-[#140d09] border border-[#b8925a]/45 px-3.5 py-2.5 text-sm text-[#f7ebd4] placeholder:text-[#8c7860] focus:outline-none focus:border-[#d8ad64]"
                    />
                    <button
                      type="button"
                      disabled={Boolean(coverUpLoadingId) || !customCoverUpDraft.trim()}
                      onClick={() => executeCoverUp("CUSTOM")}
                      className="px-4 py-2.5 rounded-md bg-[#3c2718] hover:bg-[#523521] border border-[#cfa258]/55 text-xs font-serif font-semibold text-[#f7ebd4] disabled:opacity-40 cursor-pointer shrink-0"
                    >
                      Try Scheme
                    </button>
                  </div>
                </div>
              )}

              {manhunt.evidence.filter((e) => e.status !== "ACTIVE").length > 0 && (
                <div className="pt-3 border-t border-[#b8925a]/20 space-y-2">
                  <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#a38f74]">
                    Buried &amp; Redirected Clues
                  </div>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                    {manhunt.evidence
                      .filter((e) => e.status !== "ACTIVE")
                      .map((ev) => (
                        <div
                          key={ev.id}
                          className="rounded bg-[#150e0a] border border-[#b8925a]/20 px-3 py-2 text-xs text-[#b59f82]"
                        >
                          <span className="font-mono text-[10px] text-[#cfa258] mr-2">
                            [{ev.status}]
                          </span>
                          <span className="line-through opacity-80">{ev.title}</span>
                          {ev.coverUpNote && (
                            <div className="mt-0.5 text-[11px] text-[#9b876d]">
                              {ev.coverUpNote}
                            </div>
                          )}
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* PLAYABLE INTERNAL AFFAIRS TRIBUNAL COURTROOM */}
          <div className="rounded-[2px] bg-[#1b110c]/95 border-2 border-[#a8463e]/65 p-6 space-y-5 shadow-lg">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#b8925a]/25 pb-4">
              <div>
                <div className="font-mono text-[10px] tracking-[0.2em] uppercase text-[#e69289]">
                  Internal Affairs Courtroom · Case Docket IA-19
                </div>
                <h3 className="mt-1 font-serif text-xl font-bold text-[#fff2d6]">
                  Internal Affairs Tribunal
                </h3>
                <p className="mt-1 text-xs text-[#ccb79b] max-w-2xl leading-relaxed">
                  Stand trial before the deadpan Department Arbiter while your surviving alternate selves testify against you (including animals and custom realities). Choose your defense strategy below to earn a permanent verdict stamp on My File and save the courtroom transcript to Backroom Files.
                </p>
              </div>
              {manhunt.activeVerdictStamp && (
                <div className="px-3 py-1.5 border-2 border-[#b5453e] bg-[#361412] font-mono text-xs font-bold uppercase text-[#ffd8d3]">
                  Current Stamp: {manhunt.activeVerdictStamp}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {(
                [
                  { id: "TESTIFY", label: "Testify Freely" },
                  { id: "BLACKMAIL_WITNESS", label: "Blackmail Witness" },
                  { id: "BLAME_BARNABY", label: "Blame Barnaby" },
                  { id: "BRIBE_ARBITER", label: "Bribe Arbiter" },
                  { id: "RIFT_ESCAPE", label: "Escape Through Rift" },
                  { id: "CUSTOM", label: "Custom Defense" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTribunalDefense(opt.id)}
                  className={`px-3 py-2.5 rounded-[2px] border text-xs font-serif font-semibold transition-colors cursor-pointer ${
                    tribunalDefense === opt.id
                      ? "bg-[#5c1e1a] border-[#e0b261] text-[#fff4de]"
                      : "bg-[#150d09] border-[#b8925a]/35 text-[#ccb79b] hover:border-[#d8ad64]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {tribunalDefense === "CUSTOM" && (
              <input
                type="text"
                value={tribunalCustomDraft}
                onChange={(e) => setTribunalCustomDraft(e.target.value)}
                placeholder="Type your exact courtroom argument or chaotic stunt..."
                className="w-full rounded-[2px] bg-[#140d09] border border-[#b8925a]/45 px-4 py-2.5 text-sm text-[#f7ebd4] placeholder:text-[#8c7860] focus:outline-none focus:border-[#d8ad64]"
              />
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="font-mono text-[11px] text-[#bfa786]">
                {manhunt.warrantIssued
                  ? "Warrant active: The Tribunal is demanding your immediate appearance."
                  : manhunt.heat >= 40
                    ? "Heat is elevated. You may face the Tribunal now to settle or escape charges."
                    : "You can voluntarily summon Internal Affairs anytime to test your defense."}
              </div>
              <button
                type="button"
                disabled={
                  tribunalLoading ||
                  (tribunalDefense === "CUSTOM" && !tribunalCustomDraft.trim())
                }
                onClick={executeTribunal}
                className="px-5 py-2.5 rounded-[2px] bg-[#7d221f] hover:bg-[#992a26] border border-[#dfb570] text-[#fff4de] font-serif text-sm font-bold disabled:opacity-40 cursor-pointer"
              >
                {tribunalLoading ? "Tribunal in Session..." : "Convene Tribunal"}
              </button>
            </div>

            {tribunalResult && (
              <div className="rounded-[2px] bg-[#f4ead6] border-2 border-[#7c4d29] p-5 text-[#22160d] space-y-4 shadow">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#8c643b]/35 pb-3">
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#7a1e1a]">
                      Official Courtroom Transcript · Saved to Backroom Files
                    </div>
                    <h4 className="font-serif text-xl font-bold text-[#21140b]">
                      Verdict: {tribunalResult.verdict}
                    </h4>
                  </div>
                  <span className="px-2.5 py-1 bg-[#7a1e1a] text-[#fff2dc] font-mono text-[11px] font-bold uppercase">
                    Heat After: {tribunalResult.heatAfter}%
                  </span>
                </div>

                <p className="font-serif italic text-sm text-[#3d2614]">
                  <strong>The Arbiter:</strong> &ldquo;{tribunalResult.arbiterOpening}&rdquo;
                </p>

                <div className="space-y-2">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[#6e4b2a]">
                    Witness Testimonies Called Against You
                  </div>
                  {tribunalResult.witnessTestimonies.map((w, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-[#e7d6b8] border-l-2 border-[#7a1e1a] text-sm font-serif text-[#24160d]"
                    >
                      <span className="font-mono text-[10px] font-bold uppercase text-[#7a1e1a] mr-2">
                        {w.witnessName} ({w.realityCode}):
                      </span>
                      &ldquo;{w.statement}&rdquo;
                    </div>
                  ))}
                </div>

                <p className="font-serif text-[15px] leading-relaxed text-[#22160d]">
                  {tribunalResult.verdictNarrative}
                </p>

                <div className="pt-2 border-t border-[#8c643b]/30 text-xs font-serif text-[#5e3f24]">
                  <strong>Watson:</strong> {tribunalResult.watsonAside}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 2: PULL YOURSELF FROM ANY OF THE 20 REALITIES (+ INVENT CUSTOM!) */}
      {/* ==================================================================== */}
      {subTab === "pull" && (
        <div className="space-y-6">
          {/* Invent Any Custom Reality Bar */}
          <form
            onSubmit={handlePullCustomReality}
            className="rounded-lg bg-[#1c130d]/95 border border-[#c59b57]/45 p-6 space-y-3.5 shadow-lg"
          >
            <div>
              <div className="font-mono text-[11px] tracking-[0.18em] text-[#c7a169] uppercase">
                Custom Reality Seam
              </div>
              <h2 className="mt-1 font-serif text-2xl font-bold text-[#f7ebd4]">
                Invent Any Version of Yourself
              </h2>
              <p className="mt-1 text-sm text-[#c7b398] leading-relaxed">
                Describe any bizarre timeline, a haunted vending machine, a medieval dentist, a giant pigeon who runs a hedge fund, or your own evil boss, and pull them straight to Thanksgiving dinner.
              </p>
            </div>
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
              <input
                type="text"
                value={customRealityDraft}
                onChange={(e) => setCustomRealityDraft(e.target.value)}
                disabled={pullingCustom || Boolean(pullingCode)}
                placeholder="e.g. A version of me who is a haunted vending machine in a hospital hallway..."
                className="flex-1 min-w-[220px] rounded-md bg-[#140d09] border border-[#b8925a]/45 px-4 py-3 text-sm text-[#f7ebd4] placeholder:text-[#87725c] focus:outline-none focus:border-[#d8ad64]"
              />
              <button
                type="submit"
                disabled={pullingCustom || Boolean(pullingCode) || customRealityDraft.trim().length < 3}
                className="px-5 py-3 rounded-md bg-[#7d221f] hover:bg-[#962a26] border border-[#c99752]/50 text-[#fdf3e1] font-serif text-sm font-semibold disabled:opacity-40 cursor-pointer shrink-0"
              >
                {pullingCustom ? "Pulling across..." : "Summon to Dinner"}
              </button>
            </div>
          </form>

          <div className="rounded-lg bg-[#1c130d]/95 border border-[#b8925a]/35 p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-2xl">
              <h2 className="font-serif text-xl font-bold text-[#f7ebd4]">
                Or Choose From the 20 Known Realities
              </h2>
              <p className="mt-1 text-sm text-[#c7b398] leading-relaxed">
                Every pulled guest is saved to <strong>Other Lives</strong> and immediately takes a chair at the <strong>Thanksgiving Table</strong>.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {["All", "Animal", "Opposite Gender", "Surreal & Objects", "Status & Age"].map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setPullCategory(cat)}
                    className={`px-3.5 py-1.5 rounded-md text-xs font-mono border transition-colors cursor-pointer ${
                      pullCategory === cat
                        ? "bg-[#382518] border-[#d8ad64] text-[#fff3da]"
                        : "bg-[#150e09] border-[#b8925a]/25 text-[#a89378] hover:text-[#ebd8ba]"
                    }`}
                  >
                    {cat}
                  </button>
                )
              )}
            </div>
          </div>

          {pullNotice && (
            <div className="rounded-md bg-[#261b12] border border-[#c59b57]/55 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-sm text-[#f7ebd4]">
              <span>{pullNotice}</span>
              <button
                type="button"
                onClick={() => setSubTab("convergence")}
                className="font-serif text-sm font-semibold text-[#dfb267] hover:underline cursor-pointer"
              >
                Return to Thanksgiving Table →
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredCatalog.map((item) => {
              const alreadyPulled = pulledCodes.has(item.realityCode);
              const isPulling = pullingCode === item.realityCode;
              return (
                <div
                  key={item.realityCode}
                  className="rounded-lg bg-[#f4ead6] border border-[#a88252]/65 p-5 text-[#22170f] flex flex-col justify-between gap-4 shadow"
                >
                  <div className="flex items-start gap-4">
                    <div className="h-24 w-20 shrink-0 rounded-sm overflow-hidden border border-[#7d5a34]/50 bg-[#1e140e]">
                      <IllustratedPortrait
                        variant={item.portraitVariant}
                        realityCode={item.realityCode}
                        className="h-full w-full"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="font-mono text-[10px] tracking-wider uppercase text-[#7d221f]">
                        {item.realityCode} · {item.category}
                      </div>
                      <h3 className="font-serif text-lg font-bold text-[#1f150e] leading-snug">
                        {item.shortLabel}
                      </h3>
                      <p className="text-xs text-[#59432d] leading-relaxed">
                        {item.blurb}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#8f6c43]/25 flex items-center justify-between gap-3">
                    <span className="font-mono text-[10px] text-[#755a3e] uppercase">
                      {item.species === "human" ? "Human branch" : `Species: ${item.species}`}
                    </span>
                    <button
                      type="button"
                      disabled={isPulling || Boolean(pullingCode)}
                      onClick={() =>
                        alreadyPulled
                          ? setSubTab("convergence")
                          : handlePullReality(item.realityCode)
                      }
                      className={`px-4 py-2 rounded-md text-xs font-serif font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                        alreadyPulled
                          ? "bg-[#e3d2b3] text-[#45311e] border border-[#9c794e]"
                          : "bg-[#261810] hover:bg-[#3a2519] text-[#f7ebd4]"
                      } disabled:opacity-45`}
                    >
                      {alreadyPulled ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Seated at Table
                        </>
                      ) : isPulling ? (
                        "Pulling across..."
                      ) : (
                        <>
                          <UserPlus className="h-3.5 w-3.5" />
                          Pull Into Dinner
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 3: BACKROOM FILES (REAL SPRITE LINUX DISK: CLEAN & CLEAR)       */}
      {/* ==================================================================== */}
      {subTab === "disk" && (
        <div className="space-y-6">
          <div className="rounded-lg bg-[#1c130d]/95 border border-[#b8925a]/35 p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-2xl">
              <h2 className="font-serif text-2xl font-bold text-[#f7ebd4]">
                Backroom Files
              </h2>
              <p className="mt-1.5 text-sm text-[#c7b398] leading-relaxed">
                These are real text files living on the agent&apos;s Fly.io Linux computer ({diskTelemetry?.hostname || "dool-agent"}, {diskTelemetry?.kernel || "Linux"}). If you open a private note, the person who wrote it will know, and if you leave your own note here, they will read it.
              </p>
            </div>

            <div className="flex items-center gap-4 font-mono text-xs text-[#b8a286]">
              <span>Files opened: {snoopCount}</span>
              <button
                type="button"
                onClick={loadSpriteDisk}
                className="px-3.5 py-2 rounded-md bg-[#291c14] hover:bg-[#38261b] border border-[#b8925a]/35 text-[#f2e2c6] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${diskLoading ? "animate-spin" : ""}`} />
                Refresh
              </button>
            </div>
          </div>

          <AnimatePresence>
            {snoopAlert && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="rounded-md bg-[#3c1917] border border-[#9e4742] px-5 py-3 text-sm text-[#fae2e0]"
              >
                {snoopAlert}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-6 items-start">
            {/* LEFT: CLEAN FILE LIST + LEAVE A NOTE */}
            <div className="space-y-5">
              <div className="rounded-lg bg-[#1c130d]/95 border border-[#b8925a]/35 overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#b8925a]/25 flex items-center justify-between">
                  <span className="font-serif text-base font-bold text-[#f5e7ce] inline-flex items-center gap-2">
                    <FolderOpen className="h-4 w-4 text-[#cfa258]" />
                    Folder Contents
                  </span>
                  <span className="font-mono text-[10px] text-[#9e8970]">
                    {diskFiles.length} files
                  </span>
                </div>

                <div className="divide-y divide-[#b8925a]/15">
                  {diskFiles.map((file) => {
                    const active = selectedFile?.name === file.name;
                    return (
                      <button
                        key={file.name}
                        type="button"
                        onClick={() => openDiskFile(file.name)}
                        className={`w-full text-left px-5 py-3.5 transition-colors cursor-pointer ${
                          active
                            ? "bg-[#2e2016] text-[#fff5e2]"
                            : "hover:bg-[#241912] text-[#dfcfb4]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold truncate flex items-center gap-2">
                            <FileText className="h-3.5 w-3.5 text-[#c79d58] shrink-0" />
                            {file.name}
                          </span>
                          <span className="font-mono text-[10px] text-[#a68f73] shrink-0">
                            {file.sizeBytes} B
                          </span>
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[11px] text-[#9c866b]">
                          <span>{file.ownerLabel}</span>
                          {file.classification === "FORBIDDEN" && (
                            <span className="text-[#c96e68]">Private</span>
                          )}
                          {file.snoopedCount > 0 && (
                            <span className="text-[#cfa258]">
                              Opened {file.snoopedCount}×
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Leave a Note in the Folder */}
              <form
                onSubmit={handlePlantFile}
                className="rounded-lg bg-[#1c130d]/95 border border-[#b8925a]/35 p-5 space-y-3.5"
              >
                <div>
                  <h3 className="font-serif text-base font-bold text-[#f5e7ce]">
                    Leave a Note on Disk
                  </h3>
                  <p className="text-xs text-[#ab967c] mt-0.5">
                    Write a file into the folder. Watson and your dinner guests will read it.
                  </p>
                </div>
                <input
                  type="text"
                  value={plantName}
                  onChange={(e) => setPlantName(e.target.value)}
                  placeholder="note.txt"
                  className="w-full rounded-md bg-[#140d09] border border-[#b8925a]/35 px-3.5 py-2 font-mono text-xs text-[#f5e7ce] focus:outline-none focus:border-[#d8ad64]"
                />
                <textarea
                  rows={3}
                  value={plantBody}
                  onChange={(e) => setPlantBody(e.target.value)}
                  placeholder="Write something for the others to find..."
                  className="w-full rounded-md bg-[#140d09] border border-[#b8925a]/35 px-3.5 py-2.5 text-sm text-[#f5e7ce] placeholder:text-[#7d6a54] focus:outline-none focus:border-[#d8ad64]"
                />
                <button
                  type="submit"
                  disabled={planting || !plantBody.trim()}
                  className="w-full py-2.5 rounded-md bg-[#332216] hover:bg-[#452e1e] border border-[#c59b57]/50 text-[#f7ebd4] font-serif text-sm font-semibold disabled:opacity-40 cursor-pointer"
                >
                  {planting ? "Saving..." : "Save File to Folder"}
                </button>
                {plantSuccess && (
                  <p className="text-xs text-[#d8b473]">{plantSuccess}</p>
                )}
              </form>
            </div>

            {/* RIGHT: CLEAN DOCUMENT SHEET */}
            <div className="rounded-lg bg-[#f4ead6] border border-[#a88252]/65 min-h-[480px] flex flex-col text-[#22170f] shadow">
              <div className="px-6 py-4 border-b border-[#8f6c43]/30 flex flex-wrap items-center justify-between gap-2">
                <div className="font-mono text-xs text-[#694d32] truncate">
                  {selectedFile
                    ? selectedFile.fullPath
                    : diskDir || `/home/sprite/annex-memory/${subjectCode}`}
                </div>
                {selectedFile && (
                  <div className="font-mono text-[11px] text-[#7a5d40]">
                    inode {selectedFile.inode} · {selectedFile.mode}
                  </div>
                )}
              </div>

              <div className="flex-1 p-6 sm:p-8 font-mono text-[13px] leading-7 text-[#261a11] whitespace-pre-wrap overflow-x-auto">
                {selectedFile ? (
                  fileContent
                ) : (
                  <div className="h-full py-16 text-center font-serif text-base text-[#6e553b] max-w-md mx-auto leading-relaxed">
                    Select any file on the left to read it directly off the Fly.io Sprite&apos;s disk. Opening <strong>watson_private_notes.txt</strong> or <strong>unsent_draft_r02.txt</strong> leaves a read record they will bring up later.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 4: VOICEMAILS (QUIET BRASS TAPE DECK)                            */}
      {/* ==================================================================== */}
      {subTab === "voicemails" && (
        <div className="space-y-6">
          <div className="rounded-lg bg-[#1c130d]/95 border border-[#b8925a]/35 p-6 space-y-5 shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="font-mono text-[11px] tracking-[0.18em] text-[#c7a169] uppercase">
                  Answering Machine · Late-Night Recordings
                </div>
                <h2 className="mt-1 font-serif text-2xl font-bold text-[#f7ebd4]">
                  {activeVoicemail
                    ? `${activeVoicemail.callerName} (${activeVoicemail.realityCode})`
                    : "Intercepted Voicemails"}
                </h2>
              </div>

              {voicemailPlaying && (
                <button
                  type="button"
                  onClick={() => {
                    voicemailAudio.stop();
                    setVoicemailPlaying(false);
                  }}
                  className="px-4 py-2 rounded-md bg-[#7d221f] hover:bg-[#962a26] text-[#fdf3e1] text-xs font-mono inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Square className="h-3.5 w-3.5" />
                  Stop Playback
                </button>
              )}
            </div>

            {/* Subtle Warm Brass Audio Levels + Transcript */}
            <div className="rounded-md bg-[#130d09] border border-[#b8925a]/25 p-5 space-y-4">
              <div className="flex items-end justify-center gap-1.5 h-12 px-2">
                {oscBars.map((h, i) => (
                  <div
                    key={i}
                    className="flex-1 rounded-sm transition-all duration-75"
                    style={{
                      height: `${voicemailPlaying ? h : 12}%`,
                      backgroundColor: voicemailPlaying ? "#cfa258" : "#38291d",
                    }}
                  />
                ))}
              </div>

              {activeVoicemail ? (
                <div className="pt-3 border-t border-[#b8925a]/20 space-y-2">
                  <div className="flex items-center justify-between font-mono text-[11px] text-[#b39876]">
                    <span>{activeVoicemail.recordedAtLabel}</span>
                    <span>{activeVoicemail.anomalyTag}</span>
                  </div>
                  <p className="font-serif italic text-base sm:text-lg text-[#f5e7ce] leading-relaxed">
                    &ldquo;{activeVoicemail.transcript}&rdquo;
                  </p>
                </div>
              ) : (
                <p className="text-center text-xs font-mono text-[#9c876d]">
                  Select any caller below to hear their late-night voicemail through the telephone receiver.
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {/* Uncle Barnaby Tape */}
            <div className="rounded-lg bg-[#f4ead6] border border-[#a88252]/65 p-5 text-[#22170f] flex flex-col justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="h-16 w-14 shrink-0 rounded-sm overflow-hidden border border-[#7c5834]/50">
                  <IllustratedPortrait
                    variant="uncle-u99"
                    realityCode="U-99"
                    className="h-full w-full"
                  />
                </div>
                <div className="min-w-0">
                  <div className="font-mono text-[10px] text-[#7d221f] uppercase">
                    Unlisted Caller
                  </div>
                  <div className="font-serif text-lg font-bold truncate">
                    Uncle Barnaby
                  </div>
                  <div className="text-xs text-[#634b34]">
                    Calling from the storage room
                  </div>
                </div>
              </div>
              <button
                type="button"
                disabled={voicemailLoadingId !== null}
                onClick={() => playVoicemail({ id: "u99", isUncleU99: true })}
                className="w-full py-2.5 rounded-md bg-[#261810] hover:bg-[#3a2519] text-[#f7ebd4] font-serif text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer"
              >
                <Play className="h-3.5 w-3.5" />
                {voicemailLoadingId === "u99" ? "Loading tape..." : "Play Message"}
              </button>
            </div>

            {alternates.map((alt, idx) => {
              const isDead = alt.status.toUpperCase() === "DECEASED";
              return (
                <div
                  key={alt.id}
                  className={`rounded-[2px] border p-5 flex flex-col justify-between gap-4 ${
                    isDead
                      ? "bg-[#221314] border-[#963b3a] text-[#f2dad8]"
                      : "bg-[#f4ead6] border-[#a88252]/65 text-[#22170f]"
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`h-16 w-14 shrink-0 rounded-sm overflow-hidden border ${
                        isDead
                          ? "border-[#963b3a] grayscale contrast-125 opacity-75"
                          : "border-[#7c5834]/50"
                      }`}
                    >
                      <IllustratedPortrait
                        variant={resolvePortraitVariant(alt, idx)}
                        realityCode={alt.realityCode}
                        className="h-full w-full"
                      />
                    </div>
                    <div className="min-w-0">
                      <div
                        className={`font-mono text-[10px] uppercase ${
                          isDead ? "text-[#e58c86] font-bold" : "text-[#7d221f]"
                        }`}
                      >
                        {isDead
                          ? `3 AM GHOST INTERCEPT · ${alt.realityCode}`
                          : alt.realityCode}
                      </div>
                      <div className="font-serif text-base font-bold truncate">
                        {alt.name}
                      </div>
                      <div
                        className={`text-xs truncate ${
                          isDead ? "text-[#caa7a4]" : "text-[#634b34]"
                        }`}
                      >
                        {isDead
                          ? "Calling from a disconnected timeline"
                          : alt.title}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={voicemailLoadingId !== null}
                    onClick={() =>
                      playVoicemail({
                        id: alt.id,
                        alternateLifeId: alt.id,
                        isGhost: isDead,
                      })
                    }
                    className={`w-full py-2.5 rounded-[2px] font-serif text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer ${
                      isDead
                        ? "bg-[#631c1b] hover:bg-[#7d2322] text-[#fff1ef]"
                        : "bg-[#261810] hover:bg-[#3a2519] text-[#f7ebd4]"
                    }`}
                  >
                    <Play className="h-3.5 w-3.5" />
                    {voicemailLoadingId === alt.id
                      ? "Tuning static..."
                      : isDead
                        ? "Play 3 AM Ghost Tape"
                        : "Play Message"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 6: UNCLE BARNABY'S CONTRABAND LOCKER & REALITY R00               */}
      {/* ==================================================================== */}
      {subTab === "barnaby" && (
        <div className="space-y-6">
          <div className="rounded-[2px] bg-[#1c130d]/95 border border-[#c59b57]/50 p-6 flex flex-wrap items-center gap-5 shadow-lg">
            <div className="h-24 w-20 shrink-0 rounded-sm overflow-hidden border-2 border-[#b88b4b]">
              <IllustratedPortrait
                variant="uncle-u99"
                realityCode="U-99"
                className="h-full w-full"
              />
            </div>
            <div className="flex-1 min-w-[240px]">
              <div className="font-mono text-[10px] tracking-[0.2em] uppercase text-[#dfb267]">
                Storage Room Behind Annex R19 · Unlisted Counter
              </div>
              <h2 className="mt-1 font-serif text-2xl font-bold text-[#fff2d6]">
                Uncle Barnaby&apos;s Contraband Locker
              </h2>
              <p className="mt-1 text-sm text-[#cbb599] leading-relaxed">
                Every cursed item below modifies your real Fly.io Sprite disk files and PostgreSQL timeline permanently. Use them to shed Internal Affairs heat, rig your next cover-up, or unlock the deleted proto-reality R00.
              </p>
            </div>
          </div>

          {contrabandOutcome && (
            <div className="rounded-[2px] bg-[#2a1b11] border-2 border-[#d4a55a] p-5 space-y-2 shadow-lg">
              <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#e8be72]">
                Contraband Applied · Written to Sprite Disk
              </div>
              <div className="font-serif text-lg font-bold text-[#fff4de]">
                {contrabandOutcome.headline}
              </div>
              <p className="font-serif text-sm text-[#e6d5bc] leading-relaxed">
                {contrabandOutcome.story}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* ITEM 1: USED ALIBI FROM 1998 */}
            <div className="rounded-[2px] bg-[#f4ead6] border-2 border-[#8c643b] p-5 text-[#22160d] flex flex-col justify-between gap-4 shadow">
              <div className="space-y-2">
                <div className="font-mono text-[10px] uppercase tracking-wider font-bold text-[#7a1e1a]">
                  Contraband #01 · Forged Record
                </div>
                <h3 className="font-serif text-xl font-bold">
                  Used Alibi from 1998
                </h3>
                <p className="text-xs text-[#4f3721] leading-relaxed">
                  Instantly drops Internal Affairs Heat by 40% and clears any active arrest warrant. Writes <strong>alibi_1998_forged.txt</strong> to Sprite disk and permanently injects an awkward 1998 bronze goat auction into My File.
                </p>
              </div>
              <button
                type="button"
                disabled={Boolean(contrabandLoading)}
                onClick={() => executeContraband("ALIBI_1998")}
                className="w-full py-2.5 rounded-[2px] bg-[#2b1a10] hover:bg-[#402718] text-[#fff2d6] font-serif text-sm font-semibold disabled:opacity-45 cursor-pointer"
              >
                {contrabandLoading === "ALIBI_1998"
                  ? "Stamping Forged Affidavit..."
                  : "File 1998 Alibi (-40% Heat)"}
              </button>
            </div>

            {/* ITEM 2: JAR OF BORROWED LUCK */}
            <div className="rounded-[2px] bg-[#f4ead6] border-2 border-[#8c643b] p-5 text-[#22160d] flex flex-col justify-between gap-4 shadow">
              <div className="space-y-2">
                <div className="font-mono text-[10px] uppercase tracking-wider font-bold text-[#7a1e1a]">
                  Contraband #02 · Rigged Odds
                </div>
                <h3 className="font-serif text-xl font-bold">
                  Jar of Borrowed Luck
                </h3>
                <p className="text-xs text-[#4f3721] leading-relaxed">
                  Guarantees that your very next Cover-Up move against Internal Affairs (Bury, Tamper, Frame, or Custom Scheme) succeeds 100% with zero chance of backfiring.
                </p>
              </div>
              <button
                type="button"
                disabled={Boolean(contrabandLoading) || manhunt.guaranteedNextCoverUp}
                onClick={() => executeContraband("BORROWED_LUCK")}
                className="w-full py-2.5 rounded-[2px] bg-[#2b1a10] hover:bg-[#402718] text-[#fff2d6] font-serif text-sm font-semibold disabled:opacity-50 cursor-pointer"
              >
                {manhunt.guaranteedNextCoverUp
                  ? "Luck Active for Next Cover-Up"
                  : contrabandLoading === "BORROWED_LUCK"
                    ? "Uncorking Jar..."
                    : "Uncork Borrowed Luck"}
              </button>
            </div>

            {/* ITEM 3: UNLISTED KEY TO REALITY R00 */}
            <div className="rounded-[2px] bg-[#221412] border-2 border-[#b5453e] p-5 text-[#f7e5dc] flex flex-col justify-between gap-4 shadow">
              <div className="space-y-2">
                <div className="font-mono text-[10px] uppercase tracking-wider font-bold text-[#e89189]">
                  Contraband #03 · Forbidden Proto-Reality
                </div>
                <h3 className="font-serif text-xl font-bold text-[#fff2e6]">
                  Unlisted Key to Reality R00
                </h3>
                <p className="text-xs text-[#d6bab2] leading-relaxed">
                  Unlocks <strong>Reality R00: The Unwritten Draft</strong>, the unfinished graphite-sketch prototype world D.O.O.L. tried to erase before Reality R01 was ever compiled.
                </p>
              </div>
              <button
                type="button"
                disabled={Boolean(contrabandLoading)}
                onClick={() => executeContraband("KEY_R00")}
                className="w-full py-2.5 rounded-[2px] bg-[#7a1e1a] hover:bg-[#962621] border border-[#e0b261]/70 text-[#fff3e0] font-serif text-sm font-semibold disabled:opacity-45 cursor-pointer"
              >
                {contrabandLoading === "KEY_R00"
                  ? "Turning Unlisted Key..."
                  : manhunt.unlockedR00
                    ? "Step Into Reality R00 Again"
                    : "Unlock Reality R00"}
              </button>
            </div>
          </div>

          {/* LIVE INTERACTIVE REALITY R00: THE UNWRITTEN DRAFT EXPLORER */}
          {manhunt.unlockedR00 && (
            <div className="rounded-[2px] bg-[#161210] border-2 border-dashed border-[#c59b57]/75 p-6 space-y-4 shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#b8925a]/25 pb-3">
                <div>
                  <div className="font-mono text-[10px] tracking-[0.22em] uppercase text-[#d8ad64]">
                    Proto-Coordinate R00 · Saved to reality_r00_draft.txt
                  </div>
                  <h3 className="font-serif text-xl font-bold text-[#f7ebd4]">
                    Reality R00: The Unwritten Draft
                  </h3>
                </div>
                <span className="font-mono text-[10px] uppercase px-2 py-0.5 border border-[#b8925a]/50 text-[#e0c292]">
                  Unfinished Sandbox
                </span>
              </div>

              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {(manhunt.r00Log || []).map((entry, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-[2px] bg-[#211a14] border-l-2 border-[#cfa258] font-serif text-sm text-[#eee0c6] leading-relaxed"
                  >
                    {entry}
                  </div>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!r00Draft.trim() || contrabandLoading) return;
                  executeContraband("EXPLORE_R00", r00Draft.trim());
                }}
                className="flex flex-wrap sm:flex-nowrap gap-2.5"
              >
                <input
                  type="text"
                  value={r00Draft}
                  onChange={(e) => setR00Draft(e.target.value)}
                  disabled={Boolean(contrabandLoading)}
                  placeholder="Do or ask anything inside the half-drawn proto-reality R00 (e.g. talk to Prototype v0.1, erase the sky sign)..."
                  className="flex-1 min-w-[200px] rounded-[2px] bg-[#0f0b09] border border-[#b8925a]/50 px-4 py-2.5 text-sm text-[#f7ebd4] placeholder:text-[#8c7860] focus:outline-none focus:border-[#d8ad64]"
                />
                <button
                  type="submit"
                  disabled={!r00Draft.trim() || Boolean(contrabandLoading)}
                  className="px-5 py-2.5 rounded-[2px] bg-[#5c221d] hover:bg-[#732b24] border border-[#d8ad64]/70 text-[#fff4de] font-serif text-sm font-semibold disabled:opacity-40 cursor-pointer shrink-0"
                >
                  {contrabandLoading === "EXPLORE_R00" ? "Sketching..." : "Act in R00"}
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 5: MERGE TWO SELVES & BUREAUCRATIC FORMS                         */}
      {/* ==================================================================== */}
      {subTab === "splice" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* LEFT: MERGE TWO SELVES */}
          <div className="rounded-lg bg-[#1c130d]/95 border border-[#b8925a]/35 p-6 space-y-5 shadow-lg">
            <div>
              <div className="font-mono text-[11px] tracking-[0.18em] text-[#c7a169] uppercase">
                Unsanctioned File Merge
              </div>
              <h2 className="mt-1 font-serif text-2xl font-bold text-[#f7ebd4]">
                Combine Two Alternate Selves
              </h2>
              <p className="mt-2 text-sm text-[#c7b398] leading-relaxed">
                Merge any two versions of yourself into one conflicted person. They will share a single mind, interrupt themselves mid-sentence, and join both Other Lives and the Thanksgiving table.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-mono text-[11px] text-[#c7a169] uppercase mb-1.5">
                  First Version
                </label>
                <select
                  value={sourceAId}
                  onChange={(e) => setSourceAId(e.target.value)}
                  className="w-full rounded-md bg-[#140d09] border border-[#b8925a]/45 px-3 py-2.5 text-sm font-serif text-[#f7ebd4]"
                >
                  {alternates.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.realityCode}: {a.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-mono text-[11px] text-[#c7a169] uppercase mb-1.5">
                  Second Version
                </label>
                <select
                  value={sourceBId}
                  onChange={(e) => setSourceBId(e.target.value)}
                  className="w-full rounded-md bg-[#140d09] border border-[#b8925a]/45 px-3 py-2.5 text-sm font-serif text-[#f7ebd4]"
                >
                  {alternates.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.realityCode}: {a.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="button"
              disabled={splicing || !sourceAId || !sourceBId || sourceAId === sourceBId}
              onClick={handleSplice}
              className="w-full py-3 rounded-md bg-[#7d221f] hover:bg-[#962a26] border border-[#c99752]/50 text-[#fdf3e1] font-serif text-sm font-semibold disabled:opacity-40 cursor-pointer"
            >
              {splicing ? "Merging files..." : "Merge Into One Person"}
            </button>

            {spliceError && (
              <div className="rounded-md bg-[#4a1a18] border border-[#9e3e39] p-3.5 text-xs font-mono text-[#f7dad8]">
                {spliceError}
              </div>
            )}

            {spliceResult && (
              <div className="rounded-md bg-[#f4ead6] border border-[#a88252]/65 p-5 text-[#22170f] space-y-4">
                <div className="flex items-start gap-4">
                  <div className="h-24 w-20 shrink-0 rounded-sm overflow-hidden border border-[#7c5834]/50">
                    <IllustratedPortrait
                      variant="chimera"
                      realityCode="R-ERR"
                      className="h-full w-full"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="font-mono text-[10px] uppercase text-[#7d221f]">
                      New Merged File · R-ERR
                    </div>
                    <h3 className="font-serif text-lg font-bold">
                      {spliceResult.alternateLife.name}
                    </h3>
                    <p className="mt-1.5 font-serif italic text-sm text-[#3d2b1a] leading-relaxed">
                      &ldquo;{spliceResult.openingOutburst}&rdquo;
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3 pt-2 border-t border-[#8f6c43]/25">
                  {onJumpToOtherLives && (
                    <button
                      type="button"
                      onClick={onJumpToOtherLives}
                      className="text-xs font-serif font-semibold text-[#7d221f] hover:underline cursor-pointer"
                    >
                      Open in Other Lives →
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSubTab("convergence")}
                    className="text-xs font-serif font-semibold text-[#3b2716] hover:underline cursor-pointer"
                  >
                    Seat at Thanksgiving Table →
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT: FORMS, AMBIENT STRANGENESS & PRUNE TEST */}
          <div className="rounded-lg bg-[#1c130d]/95 border border-[#b8925a]/35 p-6 space-y-6 shadow-lg">
            <div>
              <div className="font-mono text-[11px] tracking-[0.18em] text-[#c7a169] uppercase">
                Department Paperwork
              </div>
              <h2 className="mt-1 font-serif text-2xl font-bold text-[#f7ebd4]">
                Mandatory Forms &amp; Weirdness Level
              </h2>
            </div>

            {/* Quiet Strangeness Level */}
            <div className="space-y-2.5">
              <div className="text-xs font-mono uppercase text-[#b8a286]">
                Fourth-Wall Behavior (Tab Title Changes &amp; Subtle Label Shifts)
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { lvl: 0, label: "Off" },
                  { lvl: 1, label: "Subtle" },
                  { lvl: 2, label: "Frequent" },
                ].map((opt) => (
                  <button
                    key={opt.lvl}
                    type="button"
                    onClick={() => {
                      doolAudio.playKeySnap();
                      onChangeBleedLevel(opt.lvl);
                    }}
                    className={`py-2.5 rounded-md border text-sm font-serif transition-colors cursor-pointer ${
                      bleedLevel === opt.lvl
                        ? "bg-[#382518] border-[#d8ad64] text-[#fff3da] font-semibold"
                        : "bg-[#140d09] border-[#b8925a]/25 text-[#a89378]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Official Paperwork Forms */}
            <div className="space-y-2.5">
              <div className="text-xs font-mono uppercase text-[#b8a286] flex items-center gap-1.5">
                <Stamp className="h-3.5 w-3.5 text-[#cfa258]" />
                Sign a Department Form (Saved to Disk, Everyone Sees Your Answer)
              </div>
              <div className="space-y-2.5">
                {UNHINGED_FORMS.map((f, idx) => (
                  <button
                    key={f.code}
                    type="button"
                    onClick={() => onTriggerFormAudit(idx)}
                    className="w-full text-left px-4 py-3.5 rounded-md bg-[#f4ead6] hover:bg-[#faf2e2] border border-[#a88252]/65 text-[#22170f] flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div>
                      <div className="font-mono text-[10px] text-[#7d221f] uppercase">
                        {f.code}
                      </div>
                      <div className="font-serif text-sm font-bold mt-0.5">
                        {f.title}
                      </div>
                    </div>
                    <span className="text-xs font-serif text-[#6e4e2e] shrink-0">
                      Open →
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Quiet Prune Retaliation Trigger */}
            <div className="pt-4 border-t border-[#b8925a]/25 flex flex-wrap items-center justify-between gap-4">
              <div className="max-w-sm">
                <div className="font-serif text-base font-semibold text-[#f5e7ce]">
                  Threaten to Erase a Branch
                </div>
                <p className="text-xs text-[#ab967c] mt-0.5 leading-relaxed">
                  See what happens when an alternate version of you fights back against being pruned.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onTriggerReversePrune(
                    alternates[0]?.name || "Your R02 Alternate"
                  )
                }
                className="px-4 py-2.5 rounded-md bg-[#332216] hover:bg-[#4a1a18] border border-[#b8925a]/45 text-[#f7ebd4] font-serif text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <Scissors className="h-3.5 w-3.5" />
                Test Prune
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
