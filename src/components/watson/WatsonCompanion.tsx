"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  History,
  Minimize2,
  RotateCcw,
  Send,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  WatsonAnimationState,
  WatsonExpression,
} from "./WatsonCanvas3D";
import { PixarWatsonPortrait } from "@/components/art/PixarWatsonPortrait";
import { doolAudio } from "@/lib/audio";
import { watsonVoice } from "@/lib/watson-voice";
import { useSceneTransition } from "@/components/motion/SceneTransitionEngine";

export interface WatsonMessageItem {
  id: string;
  sender: string;
  content: string;
  expression?: string | null;
  suggestedReplies?: string[] | null;
  metadata?: {
    important?: boolean;
    proactive?: boolean;
    animation?: string;
    stage?: string;
    provider?: string;
  } | null;
  createdAt: string;
}

interface WatsonCompanionProps {
  messages: WatsonMessageItem[];
  expression: WatsonExpression;
  animationState: WatsonAnimationState;
  trustScore: number;
  bubbleOpen: boolean;
  setBubbleOpen: (open: boolean) => void;
  sending: boolean;
  onSendMessage: (text: string) => void;
  mode: "hero" | "dock";
}

function TypewriterText({
  text,
  reducedMotion,
}: {
  text: string;
  reducedMotion: boolean;
}) {
  const [shown, setShown] = useState(reducedMotion ? text : "");

  useEffect(() => {
    if (reducedMotion) {
      setShown(text);
      return;
    }
    setShown("");
    let idx = 0;
    const timer = window.setInterval(() => {
      idx += 2;
      if (idx >= text.length) {
        setShown(text);
        window.clearInterval(timer);
      } else {
        setShown(text.slice(0, idx));
      }
    }, 14);
    return () => window.clearInterval(timer);
  }, [text, reducedMotion]);

  return <span>{shown}</span>;
}

export function WatsonCompanion({
  messages,
  expression,
  animationState,
  trustScore,
  bubbleOpen,
  setBubbleOpen,
  sending,
  onSendMessage,
  mode,
}: WatsonCompanionProps) {
  const { reducedMotion } = useSceneTransition();
  const [draft, setDraft] = useState("");
  const [showHistory, setShowHistory] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [isSpeakingAudio, setIsSpeakingAudio] = useState(false);
  const historyEndRef = useRef<HTMLDivElement | null>(null);

  const watsonMessages = messages.filter((m) => m.sender === "WATSON");
  const latestWatson = watsonMessages[watsonMessages.length - 1] ?? null;
  const suggestedReplies = Array.isArray(latestWatson?.suggestedReplies)
    ? latestWatson.suggestedReplies
    : [
        "Absolutely!",
        "How does this work?",
        "What isn't supposed to be in my file?",
      ];

  useEffect(() => {
    return watsonVoice.subscribe(({ speaking, enabled }) => {
      setIsSpeakingAudio(speaking);
      setVoiceEnabled(enabled);
    });
  }, []);

  useEffect(() => {
    if (showHistory && historyEndRef.current) {
      historyEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, showHistory]);

  useEffect(() => {
    if (!latestWatson) return;
    // Global singleton guarantees zero overlap & never re-speaks when switching tabs!
    watsonVoice.speakIfNew(
      latestWatson.id,
      latestWatson.content,
      latestWatson.expression || expression
    );
  }, [latestWatson, expression]);

  const handleToggleVoice = () => {
    const next = !voiceEnabled;
    watsonVoice.setEnabled(next);
    if (next && latestWatson) {
      watsonVoice.speak(latestWatson.content, latestWatson.expression || expression);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || sending) return;
    setDraft("");
    onSendMessage(trimmed);
  };

  const isFlying = animationState === "flying_in";

  /* EXACT IMAGE 3 CREAM PARCHMENT SPEECH BUBBLE WITH DARK WOOD "Watson" NAMEPLATE */
  const speechBubble = (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8, scale: 0.96 }}
      transition={{ duration: 0.24 }}
      className="relative mt-3"
    >
      {/* Floating Carved Wood "Watson" Nameplate Pill */}
      <div className="flex items-center justify-between px-2 -mb-3 relative z-20">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-gradient-to-b from-[#4a2e1b] to-[#2c1a0f] border-2 border-[#d4a259] shadow-md">
          {isSpeakingAudio ? (
            <span className="inline-flex items-end gap-[2px] h-3">
              {[0, 0.15, 0.28].map((d, i) => (
                <span
                  key={i}
                  className="animate-voice-bar w-[2px] h-full rounded-full bg-[#ffd685]"
                  style={{ animationDelay: `${d}s` }}
                />
              ))}
            </span>
          ) : (
            <span className="h-2 w-2 rounded-full bg-[#f4c675]" />
          )}
          <span className="font-serif text-sm font-bold text-[#fff3d4] tracking-wide">
            Watson
          </span>
          <span className="font-mono text-[9px] uppercase text-[#e4be82]">
            • {expression}
          </span>
        </div>

        <div className="flex items-center gap-1 bg-[#2b1a10]/95 border border-[#b58443]/65 rounded-full px-1.5 py-0.5 shadow">
          {latestWatson && (
            <button
              type="button"
              title="Replay Watson's voice"
              onClick={() =>
                watsonVoice.speak(
                  latestWatson.content,
                  latestWatson.expression || expression
                )
              }
              className="p-1 text-[#e8c281] hover:text-white"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          )}
          <button
            type="button"
            title={voiceEnabled ? "Mute Watson voice" : "Enable Watson voice"}
            onClick={handleToggleVoice}
            className={`p-1 ${voiceEnabled ? "text-[#ffd685]" : "text-[#9c866b]"}`}
          >
            {voiceEnabled ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
          </button>
          <button
            type="button"
            title="Conversation History"
            onClick={() => setShowHistory((h) => !h)}
            className={`p-1 ${showHistory ? "text-[#ffd685]" : "text-[#e8c281]"}`}
          >
            <History className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Minimize"
            onClick={() => setBubbleOpen(false)}
            className="p-1 text-[#e8c281] hover:text-white"
          >
            {mode === "dock" ? (
              <X className="h-3.5 w-3.5" />
            ) : (
              <Minimize2 className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Cream Parchment Speech Bubble Body */}
      <div className="rounded-2xl bg-gradient-to-b from-[#faf0dc] to-[#ebdab9] border-[2.5px] border-[#8b5d31] shadow-[0_14px_34px_rgba(0,0,0,0.72)] p-4 pt-5 text-[#22160d]">
        {showHistory ? (
          <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`p-2 rounded-lg text-xs leading-relaxed ${
                  m.sender === "WATSON"
                    ? "bg-[#e3cfa9] text-[#22160d]"
                    : "bg-[#6b3c20] text-[#fff4de] ml-5"
                }`}
              >
                <span className="block font-mono text-[9px] uppercase opacity-75">
                  {m.sender === "WATSON" ? "WATSON" : "YOU"}
                </span>
                {m.content}
              </div>
            ))}
            <div ref={historyEndRef} />
          </div>
        ) : (
          <p className="font-serif text-[16px] sm:text-[17px] leading-snug text-[#22160d] font-medium">
            {latestWatson ? (
              <TypewriterText
                key={latestWatson.id}
                text={latestWatson.content}
                reducedMotion={reducedMotion}
              />
            ) : (
              "Welcome to D.O.O.L.! I'm Watson, your assigned companion. Ready to discover the other lives you could have lived?"
            )}
          </p>
        )}

        {/* Exact Image 1 Stacked Pill Dialogue Choices */}
        {!sending && suggestedReplies.length > 0 && (
          <div className="mt-3 space-y-1.5">
            {suggestedReplies.map((reply) => (
              <button
                key={reply}
                type="button"
                onClick={() => {
                  doolAudio.playWatsonChirp();
                  onSendMessage(reply);
                }}
                className="w-full text-left px-3.5 py-1.5 rounded-full bg-gradient-to-b from-[#5d3921] to-[#3f2414] hover:from-[#794a29] hover:to-[#54311b] border border-[#d6a65d]/75 text-xs text-[#fff4de] shadow transition-all"
              >
                ★ {reply}
              </button>
            ))}
          </div>
        )}

        {/* Speak Input */}
        <form onSubmit={handleSubmit} className="mt-3 flex items-center gap-1.5">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            disabled={sending}
            placeholder={
              sending ? "Watson is thinking..." : "Ask Watson anything..."
            }
            className="flex-1 rounded-full bg-white/85 border border-[#966838]/60 px-3.5 py-1.5 text-xs text-[#22160d] placeholder:text-[#7c5f43] focus:outline-none focus:border-dool-burgundy"
          />
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            className="p-2 rounded-full bg-dool-burgundy hover:bg-[#5e1f1e] text-[#fff4de] disabled:opacity-40"
            aria-label="Send message to Watson"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </form>
      </div>
    </motion.div>
  );

  // === HERO MODE (MAIN OFFICE LEFT-CENTER — EXACT IMAGE 3!) ===
  if (mode === "hero") {
    return (
      <div className="flex flex-col justify-between h-full">
        {/* Speech Bubble Floating Above Watson (Just like Image 3!) */}
        <AnimatePresence mode="wait">
          {bubbleOpen ? (
            speechBubble
          ) : (
            <button
              type="button"
              onClick={() => setBubbleOpen(true)}
              className="rounded-2xl bg-[#faf0dc]/95 border-2 border-[#8b5d31] p-3.5 text-left shadow-lg hover:brightness-105 transition-all"
            >
              <div className="font-mono text-[10px] font-bold text-dool-burgundy uppercase">
                CLICK TO SPEAK WITH WATSON
              </div>
              <p className="mt-1 font-serif italic text-sm text-[#22160d] line-clamp-2">
                &ldquo;{latestWatson?.content || "Ready when you are!"}&rdquo;
              </p>
            </button>
          )}
        </AnimatePresence>

        {/* Razor-Sharp Animated Pixar Sherlock-Hat Watson Perched on Red CLASSIFIED Book */}
        <motion.div
          initial={isFlying ? { x: -120, y: -70, scale: 0.72, opacity: 0 } : false}
          animate={{ x: 0, y: 0, scale: 1, opacity: 1 }}
          transition={{ duration: 1.0, ease: [0.22, 1, 0.36, 1] }}
          onClick={() => {
            doolAudio.playWatsonChirp();
            setBubbleOpen(true);
          }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") setBubbleOpen(true);
          }}
          className="relative mt-4 cursor-pointer group flex flex-col items-center"
        >
          <div className="relative w-full max-w-[300px] rounded-2xl overflow-hidden border-[3px] border-[#c7954f]/80 shadow-[0_20px_48px_rgba(0,0,0,0.85)] bg-gradient-to-b from-[#291910] via-[#1c100a] to-[#120a06]">
            <div className="flex items-center justify-center pt-3 pb-1 px-2">
              <PixarWatsonPortrait
                expression={expression}
                size="hero"
                showBook
                speaking={isSpeakingAudio}
                flying={isFlying}
              />
            </div>

            {/* Live Mood Indicator Badge */}
            <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 rounded-full bg-black/75 border border-[#e3b56c]/80 px-2.5 py-1 shadow-lg">
              <span className="h-2 w-2 rounded-full bg-[#ffd685] animate-pulse" />
              <div className="text-left leading-tight">
                <div className="font-mono text-[8px] uppercase text-[#e6bc75]">
                  MOOD
                </div>
                <div className="font-serif text-xs font-bold text-white capitalize">
                  {expression}
                </div>
              </div>
            </div>

            {/* Red CLASSIFIED Leather Spine Bar Under Watson */}
            <div className="bg-gradient-to-r from-[#6c1c1a] via-[#8b2623] to-[#5d1715] border-t-2 border-[#dca858] px-4 py-2 flex items-center justify-between">
              <span className="font-serif text-sm font-bold tracking-[0.26em] text-[#fce4b4] uppercase">
                CLASSIFIED
              </span>
              <span className="font-mono text-[10px] text-[#f5cf8d]">
                TRUST {trustScore}%
              </span>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  // === DOCK MODE ON SUB-PAGES — Positioned bottom-left so it NEVER covers right-side chat boxes! ===
  return (
    <div className="fixed bottom-4 left-4 lg:left-[264px] z-40 flex flex-col items-start gap-2 max-w-[calc(100vw-2rem)]">
      <AnimatePresence>
        {bubbleOpen && (
          <div className="w-[330px] sm:w-[370px] max-w-full">{speechBubble}</div>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => {
          doolAudio.playWatsonChirp();
          setBubbleOpen(!bubbleOpen);
        }}
        className="group flex items-center gap-2.5 rounded-full bg-gradient-to-r from-[#3a2214]/95 to-[#21130b]/95 border-2 border-[#d8a65a] p-1 pr-4 shadow-[0_12px_32px_rgba(0,0,0,0.85)] hover:border-[#ffe09e] transition-all"
      >
        <div className="h-12 w-12 rounded-full overflow-hidden border-2 border-[#f4c675] bg-[#22130b] flex items-center justify-center">
          <PixarWatsonPortrait
            expression={expression}
            size="sm"
            speaking={isSpeakingAudio}
          />
        </div>
        <div className="text-left leading-tight">
          <div className="font-serif text-sm font-bold text-[#fff3d4]">
            Watson
          </div>
          <div className="font-mono text-[9px] uppercase tracking-wider text-[#e5be7d]">
            {isSpeakingAudio ? "Speaking..." : `${expression} • Classified`}
          </div>
        </div>
      </button>
    </div>
  );
}
