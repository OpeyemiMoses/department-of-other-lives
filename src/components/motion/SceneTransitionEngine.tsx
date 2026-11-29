"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { DoolEmblem } from "@/components/ui/DoolEmblem";
import { PortalArchwayArt } from "@/components/art/RealityVistaArt";
import { doolAudio } from "@/lib/audio";

export type TransitionKind =
  | "zoom-in"
  | "zoom-out"
  | "object-focus"
  | "book-open"
  | "page-turn"
  | "portal-travel"
  | "scene-reveal"
  | "character-focus"
  | "evidence-inspect";

interface PortalOverlayState {
  active: boolean;
  kind: TransitionKind;
  title: string;
  subtitle?: string;
  accent?: string;
  code?: string;
  origin?: { x: number; y: number };
}

interface SceneTransitionContextValue {
  reducedMotion: boolean;
  setReducedMotion: (v: boolean) => void;
  triggerTransition: (
    opts: {
      kind: TransitionKind;
      title: string;
      subtitle?: string;
      accent?: string;
      code?: string;
      durationMs?: number;
      origin?: { x: number; y: number };
    },
    onMidpoint: () => void
  ) => void;
}

const SceneTransitionContext = createContext<SceneTransitionContextValue>({
  reducedMotion: false,
  setReducedMotion: () => {},
  triggerTransition: (_opts, onMidpoint) => onMidpoint(),
});

export function useSceneTransition() {
  return useContext(SceneTransitionContext);
}

export function SceneTransitionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [overlay, setOverlay] = useState<PortalOverlayState>({
    active: false,
    kind: "scene-reveal",
    title: "",
  });

  const triggerTransition = useCallback(
    (
      opts: {
        kind: TransitionKind;
        title: string;
        subtitle?: string;
        accent?: string;
        code?: string;
        durationMs?: number;
        origin?: { x: number; y: number };
      },
      onMidpoint: () => void
    ) => {
      if (reducedMotion) {
        onMidpoint();
        return;
      }

      if (opts.kind === "portal-travel") {
        doolAudio.playPortalTransit();
      } else if (opts.kind === "book-open") {
        doolAudio.playBookOpen();
      } else if (opts.kind === "page-turn") {
        doolAudio.playPageTurn();
      }

      const total =
        opts.durationMs ?? (opts.kind === "portal-travel" ? 1320 : 520);
      setOverlay({
        active: true,
        kind: opts.kind,
        title: opts.title,
        subtitle: opts.subtitle,
        accent: opts.accent || "#F2C472",
        code: opts.code,
        origin: opts.origin,
      });

      window.setTimeout(() => {
        onMidpoint();
      }, Math.round(total * 0.56));

      window.setTimeout(() => {
        setOverlay((prev) => ({ ...prev, active: false }));
      }, total);
    },
    [reducedMotion]
  );

  return (
    <SceneTransitionContext.Provider
      value={{ reducedMotion, setReducedMotion, triggerTransition }}
    >
      <div className={reducedMotion ? "reduced-motion" : ""}>{children}</div>

      <AnimatePresence>
        {overlay.active && (
          <motion.div
            key="scene-camera-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28 }}
            className="fixed inset-0 z-[95] overflow-hidden bg-[#0a0608]/95 backdrop-blur-md pointer-events-auto flex flex-col items-center justify-center"
          >
            {overlay.kind === "portal-travel" ? (
              <>
                {/* Camera Dives Straight Through the Razor-Sharp Swirling Brass Dimensional Portal Archway! */}
                <motion.div
                  initial={{ scale: 0.78, opacity: 0.45 }}
                  animate={{ scale: [0.82, 1.38, 3.6], opacity: [0.9, 1, 0] }}
                  transition={{
                    duration: 1.28,
                    times: [0, 0.55, 1],
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="pointer-events-none fixed inset-0"
                >
                  <PortalArchwayArt code={overlay.code} className="w-full h-full" />
                </motion.div>

                {/* Rotating glowing brass portal bezel */}
                <motion.div
                  initial={{ scale: 0.3, rotate: 0, opacity: 0.6 }}
                  animate={{ scale: [0.4, 1.2, 4.2], rotate: 160, opacity: [0.9, 1, 0] }}
                  transition={{ duration: 1.25, ease: [0.16, 1, 0.3, 1] }}
                  className="pointer-events-none h-72 w-72 rounded-full border-4 border-dashed border-[#f6cf84] shadow-[0_0_90px_rgba(167,108,248,0.85)]"
                />

                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: [0, 1, 1, 0], scale: [0.94, 1, 1.06, 1.15] }}
                  transition={{ duration: 1.22 }}
                  className="absolute z-10 text-center px-6"
                >
                  {overlay.code && (
                    <div className="font-mono text-xs tracking-[0.4em] uppercase text-[#fce09f] mb-2 drop-shadow">
                      ENTERING PORTAL // {overlay.code}
                    </div>
                  )}
                  <div className="font-serif text-3xl sm:text-5xl font-bold text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.95)]">
                    {overlay.title}
                  </div>
                  {overlay.subtitle && (
                    <p className="mt-2 font-mono text-xs text-[#f6e3be] tracking-wider uppercase drop-shadow">
                      {overlay.subtitle}
                    </p>
                  )}
                </motion.div>
              </>
            ) : (
              <>
                <motion.div
                  initial={{ scale: 0.78, opacity: 0 }}
                  animate={{ scale: 1.08, opacity: 1 }}
                  exit={{ scale: 1.5, opacity: 0 }}
                  transition={{ duration: 0.45 }}
                >
                  <DoolEmblem size={66} glow />
                </motion.div>
                <div className="mt-5 text-center px-6">
                  {overlay.code && (
                    <div className="font-mono text-xs tracking-[0.3em] uppercase text-[#f2c472] mb-1">
                      {overlay.code}
                    </div>
                  )}
                  <div className="font-serif text-2xl sm:text-3xl text-[#fff3d8]">
                    {overlay.title}
                  </div>
                  {overlay.subtitle && (
                    <p className="mt-1 font-mono text-xs text-[#cbb089]">
                      {overlay.subtitle}
                    </p>
                  )}
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </SceneTransitionContext.Provider>
  );
}
