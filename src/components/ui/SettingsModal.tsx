"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  Mic,
  RefreshCw,
  RotateCcw,
  Settings,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { doolAudio } from "@/lib/audio";
import { watsonVoice } from "@/lib/watson-voice";
import { useSceneTransition } from "@/components/motion/SceneTransitionEngine";

interface HealthSnapshot {
  ok: boolean;
  database?: { connected: boolean; canonicalRealitiesSeeded: number };
  sprite?: {
    reachable: boolean;
    runtime: string;
    connectorConfigured: boolean;
    model?: string | null;
  };
}

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  muted?: boolean;
  onToggleMute?: () => void;
}

export function SettingsModal({
  open,
  onClose,
  muted: controlledMuted,
  onToggleMute,
}: SettingsModalProps) {
  const { reducedMotion, setReducedMotion } = useSceneTransition();
  const [localMuted, setLocalMuted] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [health, setHealth] = useState<HealthSnapshot | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [resetNote, setResetNote] = useState<string | null>(null);

  const isMuted = controlledMuted !== undefined ? controlledMuted : localMuted;

  useEffect(() => {
    return watsonVoice.subscribe(({ enabled }) => setVoiceEnabled(enabled));
  }, []);

  const refreshHealth = () => {
    setCheckingHealth(true);
    fetch("/api/health", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setHealth(d))
      .catch(() => setHealth(null))
      .finally(() => setCheckingHealth(false));
  };

  useEffect(() => {
    if (open) {
      setResetNote(null);
      refreshHealth();
    }
  }, [open]);

  const handleToggleSfx = () => {
    if (onToggleMute) {
      onToggleMute();
    } else {
      const next = !localMuted;
      setLocalMuted(next);
      doolAudio.setMuted(next);
      if (!next) doolAudio.playKeySnap();
    }
  };

  const handleToggleVoice = () => {
    const next = !voiceEnabled;
    watsonVoice.setEnabled(next);
    if (next) {
      doolAudio.playKeySnap();
    }
  };

  const handleResetLocalProgress = () => {
    try {
      localStorage.removeItem("dool_shards");
      localStorage.removeItem("dool_vault_open");
      localStorage.removeItem("dool_r20_ending");
      setResetNote("Local Brass Key Shards & Vault cipher lock cleared, refresh page to replay the Vault puzzle.");
      doolAudio.playPageTurn();
    } catch {
      setResetNote("Could not access browser storage.");
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg wood-panel rounded-2xl overflow-hidden border-2 border-[#d4a259] shadow-[0_28px_70px_rgba(0,0,0,0.9)]"
          >
            {/* Header */}
            <div className="px-6 py-4 bg-gradient-to-r from-[#3f2515] to-[#23140c] border-b border-[#b58443]/45 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Settings className="h-5 w-5 text-[#f6cf84]" />
                <div>
                  <h2 className="font-serif text-xl font-bold text-[#fff4de]">
                    Department Settings
                  </h2>
                  <p className="font-mono text-[10px] tracking-[0.2em] text-[#e0b878] uppercase">
                    AUDIO • VOICE • MOTION • LIVE SPRITE STATUS
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close settings"
                className="h-8 w-8 rounded-full bg-black/45 border border-[#b58443]/50 flex items-center justify-center text-[#f4cf89] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Working Controls */}
            <div className="p-6 space-y-4">
              {/* 1. Sound Effects */}
              <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-black/40 border border-[#b58443]/35">
                <div className="flex items-center gap-3">
                  {isMuted ? (
                    <VolumeX className="h-5 w-5 text-[#9c8264]" />
                  ) : (
                    <Volume2 className="h-5 w-5 text-[#f6cf84]" />
                  )}
                  <div>
                    <div className="font-serif text-base font-bold text-[#fff4de]">
                      Sound Effects (SFX)
                    </div>
                    <div className="text-xs text-[#cbb089]">
                      Key unlock, page turns, stamps, portal dives, and chimes
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleToggleSfx}
                  className={`px-3.5 py-1.5 rounded-full font-mono text-xs font-bold uppercase border transition-all ${
                    !isMuted
                      ? "bg-emerald-700 border-emerald-400 text-white"
                      : "bg-[#3a2216] border-[#8f6327] text-[#cbb089]"
                  }`}
                >
                  {isMuted ? "OFF" : "ON"}
                </button>
              </div>

              {/* 2. Watson Calm Neural Voice */}
              <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-black/40 border border-[#b58443]/35">
                <div className="flex items-center gap-3">
                  <Mic className={`h-5 w-5 ${voiceEnabled ? "text-[#f6cf84]" : "text-[#9c8264]"}`} />
                  <div>
                    <div className="font-serif text-base font-bold text-[#fff4de]">
                      Watson Neural Voice
                    </div>
                    <div className="text-xs text-[#cbb089]">
                      Calm single-channel narrator (never overlaps across tabs)
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleToggleVoice}
                  className={`px-3.5 py-1.5 rounded-full font-mono text-xs font-bold uppercase border transition-all ${
                    voiceEnabled
                      ? "bg-emerald-700 border-emerald-400 text-white"
                      : "bg-[#3a2216] border-[#8f6327] text-[#cbb089]"
                  }`}
                >
                  {voiceEnabled ? "ON" : "OFF"}
                </button>
              </div>

              {/* 3. Cinematic Motion */}
              <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-black/40 border border-[#b58443]/35">
                <div className="flex items-center gap-3">
                  <Sparkles className="h-5 w-5 text-[#f6cf84]" />
                  <div>
                    <div className="font-serif text-base font-bold text-[#fff4de]">
                      Cinematic Transitions
                    </div>
                    <div className="text-xs text-[#cbb089]">
                      3D book opening and swirling dimensional portal dives
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setReducedMotion(!reducedMotion)}
                  className={`px-3.5 py-1.5 rounded-full font-mono text-xs font-bold uppercase border transition-all ${
                    !reducedMotion
                      ? "bg-emerald-700 border-emerald-400 text-white"
                      : "bg-[#3a2216] border-[#8f6327] text-[#cbb089]"
                  }`}
                >
                  {reducedMotion ? "REDUCED" : "FULL"}
                </button>
              </div>

              {/* 4. Live System Telemetry */}
              <div className="p-3.5 rounded-xl bg-black/50 border border-[#b58443]/35 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] tracking-[0.2em] text-[#f5cf87] uppercase">
                    LIVE SYSTEM TELEMETRY
                  </span>
                  <button
                    type="button"
                    onClick={refreshHealth}
                    className="inline-flex items-center gap-1 font-mono text-[10px] text-[#e8c688] hover:text-white"
                  >
                    <RefreshCw className={`h-3 w-3 ${checkingHealth ? "animate-spin" : ""}`} />
                    Refresh
                  </button>
                </div>
                {health ? (
                  <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                    <div className="flex items-center gap-1.5 text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        DB: {health.database?.connected ? `${health.database.canonicalRealitiesSeeded} Realities` : "Offline"}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        Sprite: {health.sprite?.reachable ? health.sprite.runtime : "Offline"}
                      </span>
                    </div>
                    <div className="col-span-2 text-[10px] text-[#cbb089] truncate">
                      Connector: {health.sprite?.connectorConfigured ? "Fly Sprites OpenRouter Gateway (Active)" : "Not configured"} • {health.sprite?.model || "Cascade"}
                    </div>
                  </div>
                ) : (
                  <div className="font-mono text-xs text-[#cbb089]">
                    Checking live Fly.io Sprite &amp; PostgreSQL status...
                  </div>
                )}
              </div>

              {/* 5. Replay Local Vault Puzzle */}
              <div className="flex items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleResetLocalProgress}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#b58443]/45 text-xs font-mono text-[#e8cfa5] hover:bg-black/40"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Local Vault Shards
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="gold-bevel-btn px-5 py-2 rounded font-serif text-sm font-bold"
                >
                  Done
                </button>
              </div>

              {resetNote && (
                <div className="p-2.5 rounded bg-emerald-950/60 border border-emerald-400/50 text-xs font-mono text-emerald-200">
                  {resetNote}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
