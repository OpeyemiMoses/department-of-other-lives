"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  CassetteTape,
  Dna,
  FileWarning,
  Flame,
  KeyRound,
  Paperclip,
  Scissors,
  Send,
  ShieldAlert,
  Sparkles,
  Unlock,
} from "lucide-react";
import {
  IllustratedPortrait,
  PortraitVariant,
} from "@/components/art/IllustratedPortrait";
import { RedactedText } from "@/components/ui/RedactedText";
import { useSceneTransition } from "@/components/motion/SceneTransitionEngine";
import { doolAudio } from "@/lib/audio";
import { watsonVoice } from "@/lib/watson-voice";

interface AlternateLifeItem {
  id: string;
  realityCode: string;
  name: string;
  title: string;
  status: string;
  biography: string;
  personality: string;
  lifeEvents: string[];
  regrets: string[];
  secrets: string[];
  relationshipToOriginal: string;
  divergencePoint: string;
  character?: { id: string; code: string; name: string; role: string } | null;
}

interface ChatMsg {
  id: string;
  sender: string;
  content: string;
  metadata?: {
    emotionalTone?: string;
    secretRevealed?: boolean;
    contradictionCaught?: boolean;
    evidencePresented?: string;
  } | null;
}

interface EvidenceCard {
  code: string;
  title: string;
  summary: string;
}

const CONFRONTATION_EVIDENCE: EvidenceCard[] = [
  {
    code: "EV-001",
    title: "Double Death Certificate",
    summary:
      "Two contradictory certificates for Arthur Vance dated six months apart across R01 and R02 — carrying a familiar witness flourish.",
  },
  {
    code: "EV-004",
    title: "Vault 7 Escrow Receipt",
    summary:
      "A signed R14 biographical lease dated six days before the Platform 12 disappearance in R12.",
  },
  {
    code: "EV-007",
    title: "Torn Form 000-Z",
    summary:
      "A pre-dated Department dossier opened in Annex R19 years before the subject ever turned the brass key.",
  },
  {
    code: "ANOM-R08",
    title: "144 Hz Empty Earth Tape",
    summary:
      "A repeating radio harmonic from R08 that matches the frequency leaking inside R12 and Annex R19.",
  },
];

interface OtherLivesViewProps {
  onWatsonProactive: (opts: {
    eventType: "MEET_ALTERNATE";
    eventDetail: string;
    realityCode?: string;
  }) => void;
  onMinimizeWatson?: () => void;
  onAwardShard?: (sourceId: string, label: string) => void;
  onTriggerReversePrune?: (callerName: string) => void;
  onOpenAnomalyTab?: (subTab: "convergence" | "disk" | "voicemails" | "splice") => void;
}

const STATUS_PILL_STYLE: Record<string, string> = {
  ACTIVE: "bg-emerald-700 text-white",
  MISSING: "bg-[#b32d2a] text-white",
  DECEASED: "bg-stone-700 text-stone-100",
  UNREACHABLE: "bg-[#2e5d82] text-white",
  CLASSIFIED: "bg-[#692f5c] text-white",
};

const ALT_VARIANTS: PortraitVariant[] = [
  "alt-0",
  "alt-1",
  "alt-2",
  "alt-3",
  "alt-4",
];

export function OtherLivesView({
  onWatsonProactive,
  onMinimizeWatson,
  onAwardShard,
  onTriggerReversePrune,
  onOpenAnomalyTab,
}: OtherLivesViewProps) {
  const { triggerTransition } = useSceneTransition();
  const [alternates, setAlternates] = useState<AlternateLifeItem[]>([]);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [suggested, setSuggested] = useState<string[]>([
    "Be honest — do you regret taking the other path?",
    "What secret are you hiding from the Department?",
    "Why does your reality keep bleeding into mine?",
  ]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [trustMap, setTrustMap] = useState<Record<string, number>>({});
  const [crackedMap, setCrackedMap] = useState<Record<string, boolean>>({});
  const [showEvidenceTray, setShowEvidenceTray] = useState(false);
  const [dramaticFlash, setDramaticFlash] = useState<string | null>(null);
  const [lastTone, setLastTone] = useState<string>("guarded");
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    fetch("/api/alternate-lives")
      .then((r) => r.json())
      .then((d) => {
        if (d.alternateLives) setAlternates(d.alternateLives);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const selected = selectedIdx !== null ? alternates[selectedIdx] ?? null : null;
  const currentTrust = selected ? trustMap[selected.id] ?? 30 : 30;
  const isSecretCracked = selected ? Boolean(crackedMap[selected.id]) : false;

  const openAlternate = (alt: AlternateLifeItem, idx: number) => {
    watsonVoice.stop();
    onMinimizeWatson?.();
    setChatError(null);
    setShowEvidenceTray(false);
    setDramaticFlash(null);
    setLastTone("guarded");

    triggerTransition(
      {
        kind: "character-focus",
        code: alt.realityCode,
        title: alt.name,
        subtitle: `Opening Live Interrogation Channel (${alt.status})...`,
      },
      async () => {
        setSelectedIdx(idx);
        setMessages([]);
        if (alt.character?.id) {
          try {
            const res = await fetch(`/api/characters/${alt.character.id}/chat`);
            const data = await res.json();
            if (
              Array.isArray(data.conversation?.messages) &&
              data.conversation.messages.length > 0
            ) {
              setMessages(data.conversation.messages);
              const revealedBefore = data.conversation.messages.some(
                (m: ChatMsg) => m.metadata?.secretRevealed
              );
              if (revealedBefore) {
                setCrackedMap((prev) => ({ ...prev, [alt.id]: true }));
                setTrustMap((prev) => ({ ...prev, [alt.id]: 100 }));
              }
            } else {
              setMessages([
                {
                  id: `intro-${alt.id}`,
                  sender: "CHARACTER",
                  content: `Well, well... the R01 version of me finally cracked the leather book open. You walked one way at "${alt.divergencePoint}" — I lived the fallout in ${alt.realityCode}. Go ahead: ask me what you're really afraid to know.`,
                },
              ]);
            }
          } catch {
            setChatError(
              "Could not load prior message log — you can still start speaking below."
            );
          }
        }
      }
    );
  };

  const sendMessage = async (
    text: string,
    presentedEvidence?: EvidenceCard,
    threatenPrune = false
  ) => {
    if (!selected?.character?.id || !text.trim() || sending) return;
    const trimmed = text.trim();
    const optimisticId = `temp-${Date.now()}`;
    setChatError(null);
    setDraft("");
    setShowEvidenceTray(false);
    setSending(true);

    if (threatenPrune) {
      doolAudio.playPortalTransit();
      setDramaticFlash(
        `✂️ SPRITE CHECKPOINT PRUNE THREATENED ON ${selected.name.toUpperCase()} (${selected.realityCode})!`
      );
      window.setTimeout(() => setDramaticFlash(null), 2800);
    } else if (presentedEvidence) {
      doolAudio.playStampThud();
      setDramaticFlash(`⚡ EVIDENCE SLAMMED: ${presentedEvidence.code} — ${presentedEvidence.title}`);
      window.setTimeout(() => setDramaticFlash(null), 2400);
    } else {
      doolAudio.playPageTurn();
    }

    setMessages((prev) => [
      ...prev,
      {
        id: optimisticId,
        sender: "SUBJECT",
        content: threatenPrune
          ? `[THREATENS SPRITE CHECKPOINT PRUNE] ${trimmed}`
          : presentedEvidence
            ? `[PRESENTS ${presentedEvidence.code}: ${presentedEvidence.title}] ${trimmed}`
            : trimmed,
      },
    ]);

    try {
      const res = await fetch(`/api/characters/${selected.character.id}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          presentedEvidence: presentedEvidence ?? null,
          currentTrust,
          threatenPrune,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.characterMessage) {
        setChatError(
          data.error || "Cross-reality signal dropped. Try sending again."
        );
        return;
      }

      setMessages((prev) => [
        ...prev.filter((m) => m.id !== optimisticId),
        {
          ...data.userMessage,
          content: threatenPrune
            ? `[THREATENS SPRITE CHECKPOINT PRUNE] ${data.userMessage.content}`
            : presentedEvidence
              ? `[PRESENTS ${presentedEvidence.code}: ${presentedEvidence.title}] ${data.userMessage.content}`
              : data.userMessage.content,
        },
        data.characterMessage,
      ]);

      if (data.proposal?.retaliateGlitch || threatenPrune) {
        onTriggerReversePrune?.(selected.name);
      }

      const delta = typeof data.proposal?.trustDelta === "number" ? data.proposal.trustDelta : 12;
      const nextTrust = Math.max(0, Math.min(100, currentTrust + delta));
      setTrustMap((prev) => ({ ...prev, [selected.id]: nextTrust }));

      if (data.proposal?.emotionalTone) {
        setLastTone(data.proposal.emotionalTone);
      }

      if (
        (data.proposal?.secretRevealed ||
          data.proposal?.contradictionCaught ||
          nextTrust >= 80) &&
        !crackedMap[selected.id]
      ) {
        setCrackedMap((prev) => ({ ...prev, [selected.id]: true }));
        doolAudio.playKeyUnlock();
        setDramaticFlash(
          `🔓 SECRET CRACKED (${selected.realityCode}) — +1 BRASS KEY SHARD EARNED!`
        );
        window.setTimeout(() => setDramaticFlash(null), 3600);
        onAwardShard?.(
          `secret-${selected.realityCode}`,
          `Cracked ${selected.name}'s secret in ${selected.realityCode}`
        );
      }

      if (Array.isArray(data.proposal?.suggestedReplies)) {
        setSuggested(data.proposal.suggestedReplies);
      }
      if (data.proposal?.watsonObservation) {
        onWatsonProactive({
          eventType: "MEET_ALTERNATE",
          eventDetail: data.proposal.watsonObservation,
          realityCode: selected.realityCode,
        });
      }
    } catch {
      setChatError("Unable to reach the Department channel. Please try again.");
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="p-12 text-center font-serif text-xl text-[#f4cf89]">
        Locating your five alternate existences...
      </div>
    );
  }

  /* === ZOOMED LIVE INTERROGATION STAGE WITH TRUST GAUGE & EVIDENCE CONFRONTATION === */
  if (selected && selectedIdx !== null) {
    const portraitVariant: PortraitVariant =
      selected.realityCode === "R-ERR"
        ? "chimera"
        : ALT_VARIANTS[selectedIdx % ALT_VARIANTS.length];
    const events = Array.isArray(selected.lifeEvents) ? selected.lifeEvents : [];
    const secrets = Array.isArray(selected.secrets) ? selected.secrets : [];

    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        className="space-y-4 pb-24"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setSelectedIdx(null)}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#2b1a10]/90 border border-[#d6a65d]/70 font-serif text-sm text-[#fce4b4] hover:border-[#ffe29e]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to All Five Other Lives
          </button>

          {/* Live Breakthrough / Secret Crack Gauge */}
          <div className="flex items-center gap-3 px-4 py-1.5 rounded-full bg-black/65 border border-[#d6a65d]/65">
            <span className="font-mono text-[10px] uppercase text-[#f4cf89]">
              PRESSURE / TRUST
            </span>
            <div className="w-28 h-2.5 rounded-full bg-[#24160e] border border-[#b58443]/60 overflow-hidden">
              <motion.div
                animate={{ width: `${currentTrust}%` }}
                className={`h-full ${
                  isSecretCracked
                    ? "bg-emerald-400"
                    : "bg-gradient-to-r from-[#d16a38] to-[#ffd875]"
                }`}
              />
            </div>
            <span className="font-mono text-xs font-bold text-[#ffe5a3]">
              {currentTrust}%
            </span>
            <span
              className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold uppercase ${
                isSecretCracked
                  ? "bg-emerald-700 text-white"
                  : "bg-[#6d2020] text-[#ffe1de]"
              }`}
            >
              {isSecretCracked ? "🔓 SECRET CRACKED" : "🔒 SECRET GUARDED"}
            </span>
          </div>
        </div>

        {/* Dramatic Evidence Slam / Secret Cracked Banner */}
        <AnimatePresence>
          {dramaticFlash && (
            <motion.div
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8 }}
              className="rounded-xl bg-gradient-to-r from-[#7d1f1d] via-[#b8362a] to-[#7d1f1d] border-2 border-[#ffe294] px-5 py-3 text-center font-mono text-xs sm:text-sm font-bold tracking-wider text-[#fff8e3] shadow-[0_0_32px_rgba(255,214,120,0.55)]"
            >
              {dramaticFlash}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="grid grid-cols-1 lg:grid-cols-[330px_1fr] gap-6 items-start">
          {/* LEFT: RAZOR-SHARP ILLUSTRATED PORTRAIT + DOSSIER */}
          <div className="wood-panel rounded-2xl overflow-hidden">
            <div className="relative h-72 w-full">
              <IllustratedPortrait
                variant={portraitVariant}
                name={selected.name}
                realityCode={selected.realityCode}
                className="h-full w-full"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#19100b] via-transparent to-transparent" />
              <span
                className={`absolute top-3 right-3 px-2.5 py-0.5 rounded font-mono text-[10px] font-bold uppercase shadow ${
                  STATUS_PILL_STYLE[selected.status] || "bg-[#5e381d] text-white"
                }`}
              >
                {selected.status}
              </span>
              <div className="absolute bottom-3 left-4 right-4">
                <div className="font-mono text-xs text-[#f6cf84] uppercase">
                  {selected.realityCode} • Mood: {lastTone}
                </div>
                <h2 className="font-serif text-2xl font-bold text-white leading-tight">
                  {selected.name}
                </h2>
                <div className="font-serif italic text-sm text-[#e8cfa5]">
                  {selected.title}
                </div>
              </div>
            </div>

            <div className="p-4 space-y-3 text-xs text-[#e8d5b3]">
              <p className="leading-relaxed">{selected.biography}</p>
              <div className="pt-2 border-t border-[#b58443]/30">
                <span className="font-mono text-[10px] text-[#f2c472] uppercase block">
                  Divergence Point
                </span>
                <p className="mt-0.5">{selected.divergencePoint}</p>
              </div>
              {events.length > 0 && (
                <div>
                  <span className="font-mono text-[10px] text-[#f2c472] uppercase block">
                    Recorded Events
                  </span>
                  <ul className="mt-1 list-disc pl-4 space-y-1 text-[#d1b993]">
                    {events.map((e, i) => (
                      <li key={i}>{e}</li>
                    ))}
                  </ul>
                </div>
              )}
              {secrets.length > 0 && (
                <div className="p-2.5 rounded-lg bg-black/40 border border-[#b58443]/40">
                  <span className="font-mono text-[10px] text-[#f5cf87] uppercase flex items-center gap-1 mb-1">
                    {isSecretCracked ? (
                      <>
                        <Unlock className="h-3 w-3 text-emerald-400" />
                        CONFESSION UNLOCKED (+1 SHARD)
                      </>
                    ) : (
                      <>
                        <ShieldAlert className="h-3 w-3 text-[#e58e8b]" />
                        HIDDEN SECRET — CONFRONT TO CRACK
                      </>
                    )}
                  </span>
                  {isSecretCracked ? (
                    <p className="text-emerald-200 font-serif text-sm">
                      {secrets[0]}
                    </p>
                  ) : (
                    <RedactedText text={secrets[0]} revealable={false} />
                  )}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: LIVE INTERROGATION ROOM WITH PRESENT EVIDENCE BUTTON! */}
          <div className="wood-panel rounded-2xl flex flex-col min-h-[580px] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#b58443]/40 bg-gradient-to-r from-[#3a2315] to-[#23140c] flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-mono text-[10px] tracking-[0.22em] text-[#f4c675] uppercase">
                  LIVE AI INTERROGATION // {selected.realityCode}
                </div>
                <div className="font-serif text-xl font-bold text-[#fff4de]">
                  Speaking with {selected.name}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={sending}
                  onClick={() =>
                    sendMessage(
                      `I'm hovering over the Fly.io Sprite checkpoint button right now. Give me one reason not to prune branch ${selected.realityCode}!`,
                      undefined,
                      true
                    )
                  }
                  className="px-3 py-1.5 rounded-full font-mono text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 border-2 bg-[#4a1228] border-[#ff7de8]/75 text-[#ffd9fb] hover:bg-[#691839] transition-all cursor-pointer"
                >
                  <Scissors className="h-3.5 w-3.5" />
                  Threaten Prune
                </button>

                {onOpenAnomalyTab && (
                  <button
                    type="button"
                    onClick={() => onOpenAnomalyTab("voicemails")}
                    className="px-3 py-1.5 rounded-full font-mono text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 border border-[#b58443]/70 bg-black/45 text-[#f7d894] hover:border-[#ffe29e] transition-all cursor-pointer"
                  >
                    <CassetteTape className="h-3.5 w-3.5" />
                    144 Hz Tape
                  </button>
                )}

                <button
                  type="button"
                  disabled={sending}
                  onClick={() => setShowEvidenceTray((v) => !v)}
                  className={`px-3.5 py-1.5 rounded-full font-mono text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 border-2 transition-all cursor-pointer ${
                    showEvidenceTray
                      ? "bg-[#b8322c] border-[#ffe194] text-white shadow-[0_0_18px_rgba(255,214,120,0.6)]"
                      : "bg-[#54221d] border-[#e2a957] text-[#ffe8b5] hover:bg-[#732a23]"
                  }`}
                >
                  <FileWarning className="h-3.5 w-3.5" />
                  {showEvidenceTray ? "Close Evidence Tray" : "⚡ Present Evidence!"}
                </button>
              </div>
            </div>

            {/* Expandable "SLAM EVIDENCE ON THE TABLE!" Confrontation Drawer */}
            <AnimatePresence>
              {showEvidenceTray && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden bg-[#2b1411] border-b-2 border-[#d6a65d]/70"
                >
                  <div className="p-3.5 space-y-2">
                    <div className="font-mono text-[10px] tracking-[0.18em] text-[#ffd985] uppercase">
                      CLICK ANY EVIDENCE ITEM TO CONFRONT {selected.name.toUpperCase()} RED-HANDED:
                    </div>
                    <div className="grid sm:grid-cols-2 gap-2">
                      {CONFRONTATION_EVIDENCE.map((ev) => (
                        <button
                          key={ev.code}
                          type="button"
                          disabled={sending}
                          onClick={() =>
                            sendMessage(
                              `Explain ${ev.title} (${ev.code}) — don't lie to me!`,
                              ev
                            )
                          }
                          className="text-left p-2.5 rounded-lg bg-[#f3e3c3] hover:bg-[#fff0d0] border-2 border-[#8c5d30] text-[#22160d] transition-all hover:scale-[1.01]"
                        >
                          <div className="flex items-center justify-between font-mono text-[10px] font-bold text-dool-burgundy">
                            <span>{ev.code}</span>
                            <span>SLAM PROOF →</span>
                          </div>
                          <div className="font-serif text-sm font-bold">
                            {ev.title}
                          </div>
                          <div className="text-[11px] text-[#523822] line-clamp-2">
                            {ev.summary}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Live Conversation Stream */}
            <div className="flex-1 p-5 space-y-3.5 overflow-y-auto max-h-[380px]">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`max-w-[88%] rounded-2xl p-3.5 shadow-md ${
                    m.sender === "SUBJECT"
                      ? "ml-auto bg-gradient-to-b from-[#6a3c20] to-[#4b2914] border border-[#d6a65d]/65 text-[#fff4de] text-sm"
                      : "bg-gradient-to-b from-[#faf0dc] to-[#ebdab9] border-2 border-[#8b5d31] text-[#22160d] font-serif text-[16px] leading-snug"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span
                      className={`font-mono text-[9px] uppercase tracking-wider ${
                        m.sender === "SUBJECT"
                          ? "text-[#f5cf8d]"
                          : "text-dool-burgundy font-bold"
                      }`}
                    >
                      {m.sender === "SUBJECT" ? "YOU (R01)" : selected.name}
                    </span>
                    {m.metadata?.emotionalTone && m.sender !== "SUBJECT" && (
                      <span className="font-mono text-[9px] uppercase px-1.5 py-0.5 rounded bg-[#d9be8e] text-[#4d2f16]">
                        {m.metadata.emotionalTone}
                      </span>
                    )}
                  </div>
                  {m.content}
                </div>
              ))}

              {sending && (
                <div className="max-w-[75%] rounded-2xl bg-[#faf0dc]/90 border-2 border-[#8b5d31] p-3.5 text-[#5c3d22] font-serif italic text-sm flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-dool-burgundy animate-spin" />
                  {selected.name} is reacting live across {selected.realityCode}...
                </div>
              )}

              {chatError && (
                <div className="p-3 rounded-lg bg-[#5b1d1b] border border-[#df6d69] text-xs font-mono text-[#ffe0de]">
                  {chatError}
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Suggested Bold Prompts + Free-Text Input */}
            <div className="p-4 border-t border-[#b58443]/40 bg-black/40 space-y-3">
              <div className="space-y-1.5">
                {suggested.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={sending}
                    onClick={() => sendMessage(q)}
                    className="w-full text-left px-4 py-2 rounded-full bg-gradient-to-b from-[#faf0dc] to-[#ead7b2] hover:brightness-105 border border-[#8e6236] text-xs sm:text-sm font-serif font-semibold text-[#22160d] shadow disabled:opacity-45 transition-all"
                  >
                    💬 {q.replace(/^"|"$/g, "")}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage(draft);
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  disabled={sending}
                  placeholder={
                    sending
                      ? `Waiting for ${selected.name}...`
                      : `Interrogate or talk freely with ${selected.name}...`
                  }
                  className="flex-1 rounded-full bg-[#1a110b] border-2 border-[#c89652]/65 px-4 py-2.5 text-sm text-[#fff4de] placeholder:text-[#9c8264] focus:outline-none focus:border-[#ffe09e]"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  className="gold-bevel-btn px-5 py-2.5 rounded-full inline-flex items-center gap-1.5 font-serif text-sm font-bold disabled:opacity-40"
                >
                  Send
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  /* === GALLERY VIEW: RAZOR-SHARP PINNED PORTRAIT CARDS + WEIRD LAB SHORTCUTS === */
  return (
    <div className="space-y-6 pb-20">
      <div className="max-w-3xl mx-auto rounded-xl bg-gradient-to-b from-[#492c1b] to-[#26160d] border-2 border-[#d4a259] px-6 py-4 text-center shadow-lg space-y-3">
        <div>
          <h1 className="font-serif text-3xl font-bold tracking-[0.16em] text-[#fce4b4] uppercase">
            OTHER LIVES ({alternates.length})
          </h1>
          <p className="font-mono text-[10px] tracking-[0.22em] text-[#e0b878] uppercase mt-0.5">
            INTERROGATE, THREATEN PRUNING, OR SEAT ALL VERSIONS OF YOURSELF AT THE CONVERGENCE TABLE
          </p>
        </div>

        {onOpenAnomalyTab && (
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => onOpenAnomalyTab("convergence")}
              className="px-3.5 py-1.5 rounded-full bg-[#521b5c] hover:bg-[#6d247a] border border-[#ed9eff] text-[#fde5ff] font-mono text-[11px] font-bold inline-flex items-center gap-1.5 shadow cursor-pointer"
            >
              <Flame className="h-3.5 w-3.5 text-amber-300" />
              Summon All to Convergence Table
            </button>
            <button
              type="button"
              onClick={() => onOpenAnomalyTab("voicemails")}
              className="px-3.5 py-1.5 rounded-full bg-[#2b1a10] hover:bg-[#3f2617] border border-[#d6a65d] text-[#ffe8b5] font-mono text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CassetteTape className="h-3.5 w-3.5" />
              144 Hz Voicemails
            </button>
            <button
              type="button"
              onClick={() => onOpenAnomalyTab("splice")}
              className="px-3.5 py-1.5 rounded-full bg-[#193042] hover:bg-[#224561] border border-[#6df5ff] text-[#d6fcff] font-mono text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Dna className="h-3.5 w-3.5" />
              Splice Two Selves (R-ERR)
            </button>
          </div>
        )}
      </div>

      <div
        className={`grid grid-cols-1 sm:grid-cols-2 ${
          alternates.length > 5 ? "lg:grid-cols-3" : "lg:grid-cols-5"
        } gap-4`}
      >
        {alternates.map((alt, idx) => {
          const cracked = Boolean(crackedMap[alt.id]);
          const isChimera = alt.realityCode === "R-ERR";
          return (
            <motion.button
              key={alt.id}
              type="button"
              whileHover={{ y: -6, rotate: idx % 2 === 0 ? -0.8 : 0.8 }}
              onClick={() => openAlternate(alt, idx)}
              className={`group relative parchment-clipboard rounded-md p-3 pt-5 text-center flex flex-col justify-between transition-all hover:brightness-[1.03] ${
                isChimera ? "ring-2 ring-[#e855c5] shadow-[0_0_24px_rgba(232,85,197,0.45)]" : ""
              }`}
            >
              <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 h-6 w-6 rounded-full bg-gradient-to-b from-[#ecc277] to-[#8f6327] border border-[#533410] flex items-center justify-center text-[#26160b] shadow">
                {cracked ? <KeyRound className="h-3.5 w-3.5" /> : <Paperclip className="h-3.5 w-3.5" />}
              </span>

              <div>
                <div className="aspect-[4/5] w-full overflow-hidden rounded-sm border-2 border-[#7c5834]/50 shadow-inner bg-[#22160d]">
                  <IllustratedPortrait
                    variant={
                      isChimera
                        ? "chimera"
                        : ALT_VARIANTS[idx % ALT_VARIANTS.length]
                    }
                    name={alt.name}
                    realityCode={alt.realityCode}
                    className="h-full w-full group-hover:scale-105 transition-transform duration-500"
                  />
                </div>

                <h2 className="mt-3 font-serif text-lg font-bold text-[#22160d] leading-snug">
                  {alt.title}
                </h2>
                <div className="font-mono text-xs font-bold text-[#5e4128] mt-0.5">
                  {alt.realityCode}
                </div>
              </div>

              <div className="mt-3 space-y-2">
                <span
                  className={`block w-full py-1 rounded-sm font-mono text-[11px] font-bold tracking-widest uppercase shadow-sm ${
                    cracked
                      ? "bg-emerald-700 text-white"
                      : STATUS_PILL_STYLE[alt.status] || "bg-[#5e381d] text-white"
                  }`}
                >
                  {cracked ? "🔓 SECRET CRACKED" : alt.status}
                </span>
                <span className="block font-mono text-[10px] text-dool-burgundy font-bold group-hover:underline">
                  INTERROGATE →
                </span>
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
