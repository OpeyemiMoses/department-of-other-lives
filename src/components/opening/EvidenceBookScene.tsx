"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Volume2, VolumeX, Settings } from "lucide-react";
import { DoolEmblem } from "@/components/ui/DoolEmblem";
import { Stamp } from "@/components/ui/Stamp";
import { SettingsModal } from "@/components/ui/SettingsModal";
import { doolAudio } from "@/lib/audio";
import { useSceneTransition } from "@/components/motion/SceneTransitionEngine";

interface EvidenceBookSceneProps {
  onBookEntered: () => void;
  onReturningLoginSuccess?: () => void;
}

type BookStage = "desk" | "snapped" | "turning_key" | "opening_cover" | "diving_in";

export function EvidenceBookScene({ onBookEntered }: EvidenceBookSceneProps) {
  const { reducedMotion } = useSceneTransition();
  const [lampLit, setLampLit] = useState(false);
  const [stage, setStage] = useState<BookStage>("desk");
  const [muted, setMuted] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [keyOffset, setKeyOffset] = useState({ x: 0, y: 0 });
  const [proximity, setProximity] = useState(0);

  const lockRef = useRef<HTMLDivElement | null>(null);
  const keyOriginRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{
    pointerX: number;
    pointerY: number;
    startX: number;
    startY: number;
  } | null>(null);
  const playedHumRef = useRef(false);

  useEffect(() => {
    const t = window.setTimeout(() => setLampLit(true), 200);
    return () => window.clearTimeout(t);
  }, []);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    doolAudio.setMuted(next);
  };

  const triggerUnlockSequence = () => {
    if (stage !== "desk") return;

    if (lockRef.current && keyOriginRef.current) {
      const lockRect = lockRef.current.getBoundingClientRect();
      const originRect = keyOriginRef.current.getBoundingClientRect();
      const targetX =
        lockRect.left + lockRect.width / 2 - (originRect.left + originRect.width / 2);
      const targetY =
        lockRect.top + lockRect.height / 2 - (originRect.top + originRect.height / 2);
      setKeyOffset({ x: targetX, y: targetY });
    }

    setProximity(1);
    setStage("snapped");
    doolAudio.playUnlockMechanism();

    if (reducedMotion) {
      setStage("opening_cover");
      window.setTimeout(() => onBookEntered(), 420);
      return;
    }

    window.setTimeout(() => setStage("turning_key"), 240);
    window.setTimeout(() => {
      setStage("opening_cover");
      doolAudio.playBookOpen();
    }, 900);
    window.setTimeout(() => {
      setStage("diving_in");
    }, 1820);
    window.setTimeout(() => {
      onBookEntered();
    }, 2880);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stage !== "desk") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    doolAudio.playKeyPickup();
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      startX: keyOffset.x,
      startY: keyOffset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !dragStartRef.current || stage !== "desk") return;

    const dx = e.clientX - dragStartRef.current.pointerX;
    const dy = e.clientY - dragStartRef.current.pointerY;
    let nextX = dragStartRef.current.startX + dx;
    let nextY = dragStartRef.current.startY + dy;

    if (lockRef.current && keyOriginRef.current) {
      const lockRect = lockRef.current.getBoundingClientRect();
      const originRect = keyOriginRef.current.getBoundingClientRect();
      const lockCenterX = lockRect.left + lockRect.width / 2;
      const lockCenterY = lockRect.top + lockRect.height / 2;
      const keyCenterX = originRect.left + originRect.width / 2 + nextX;
      const keyCenterY = originRect.top + originRect.height / 2 + nextY;

      const dist = Math.hypot(lockCenterX - keyCenterX, lockCenterY - keyCenterY);
      const prox = Math.max(0, Math.min(1, 1 - dist / 260));
      setProximity(prox);

      if (dist < 135) {
        if (!playedHumRef.current) {
          playedHumRef.current = true;
          doolAudio.playMagneticHum();
        }
        const pull = (1 - dist / 135) * 0.45;
        nextX += (lockCenterX - keyCenterX) * pull;
        nextY += (lockCenterY - keyCenterY) * pull;
      } else {
        playedHumRef.current = false;
      }

      if (dist < 62) {
        setDragging(false);
        dragStartRef.current = null;
        triggerUnlockSequence();
        return;
      }
    }

    setKeyOffset({ x: nextX, y: nextY });
  };

  const handlePointerUp = () => {
    if (!dragging) return;
    setDragging(false);
    dragStartRef.current = null;
    if (stage === "desk") {
      setKeyOffset({ x: 0, y: 0 });
      setProximity(0);
      playedHumRef.current = false;
    }
  };

  const isUnlocked = stage !== "desk";
  const isCoverOpen = stage === "opening_cover" || stage === "diving_in";
  const isDiving = stage === "diving_in";

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#0e0907] flex flex-col justify-between select-none">
      {/* FULL-BLEED PIXAR OBSERVATORY DESK BACKDROP (Lamp, Armillary, Mug, Twilight Portal Window, Peeking Watson!) */}
      <motion.div
        initial={{ opacity: 0.08, scale: 1.04 }}
        animate={{ opacity: lampLit ? 1 : 0.1, scale: 1 }}
        transition={{ duration: 1.6, ease: "easeOut" }}
        className="pointer-events-none absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: "url('/art/opening-desk.jpg')" }}
      />

      {/* Warm cinematic vignette emphasizing the center desk & book */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 60% 62% at 50% 48%, rgba(255, 200, 120, 0.06) 0%, rgba(16, 10, 7, 0.45) 68%, rgba(10, 6, 5, 0.85) 100%)",
        }}
      />

      {/* Floating warm golden dust particles */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {[
          { left: "22%", top: "24%", delay: "0s", size: 3.5 },
          { left: "36%", top: "62%", delay: "2.1s", size: 2.5 },
          { left: "51%", top: "18%", delay: "3.8s", size: 3 },
          { left: "68%", top: "42%", delay: "1.1s", size: 3 },
          { left: "44%", top: "74%", delay: "5.2s", size: 2.5 },
        ].map((p, idx) => (
          <span
            key={idx}
            className="animate-dust absolute rounded-full bg-[#ffd894]/70"
            style={{
              left: p.left,
              top: p.top,
              width: p.size,
              height: p.size,
              animationDelay: p.delay,
            }}
          />
        ))}
      </div>

      {/* TOP HEADER — Exact Image 4 Branding Top-Left + Brass Gear Top-Right */}
      <header className="relative z-20 flex items-center justify-between px-6 pt-5">
        <div className="flex items-center gap-3 drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
          <DoolEmblem size={42} glow />
          <div>
            <div className="font-serif text-xl sm:text-2xl tracking-[0.14em] text-[#fce7c0] font-bold leading-none">
              D.O.O.L.
            </div>
            <div className="font-serif text-[10px] tracking-[0.2em] text-[#e5be7d] uppercase mt-0.5">
              THE DEPARTMENT OF OTHER LIVES
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            doolAudio.playKeySnap();
            setSettingsOpen(true);
          }}
          title="Open Settings"
          aria-label="Open Settings"
          className="h-10 w-10 rounded-full border-2 border-[#d4a55f]/70 bg-[#1b110b]/85 flex items-center justify-center text-[#f4cf89] hover:border-[#ffe2a3] shadow-lg transition-all cursor-pointer"
        >
          <Settings className="h-4 w-4" />
        </button>
      </header>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        muted={muted}
        onToggleMute={toggleMute}
      />

      {/* CENTER STAGE: HUGE LEATHER CLASSIFIED EVIDENCE BOOK DEAD-CENTER + DRAGGABLE GOLD KEY ON RIGHT */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-2">
        <motion.div
          animate={
            isDiving
              ? {
                  scale: 3.1,
                  x: 20,
                  y: -26,
                  opacity: 0.14,
                  filter: "blur(5px)",
                }
              : isCoverOpen
                ? { scale: 1.15, y: -4, opacity: 1, filter: "blur(0px)" }
                : { scale: 1, x: 0, y: 0, opacity: 1, filter: "blur(0px)" }
          }
          transition={{
            duration: isDiving ? 1.05 : 0.85,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="relative flex flex-col items-center justify-center"
          style={{ perspective: "1800px" }}
        >
          {/* Dead-Center Book + Ornate Gold Key beside the brass clasp */}
          <div className="relative flex flex-col md:flex-row items-center justify-center">
            {/* THE PHYSICAL EVIDENCE BOOK */}
            <motion.div
              initial={{ opacity: 0, y: 20, rotateX: 8 }}
              animate={{
                opacity: lampLit ? 1 : 0,
                y: lampLit ? 0 : 20,
                rotateX: isCoverOpen ? 2 : 7 - proximity * 3,
                rotateY: isCoverOpen ? 0 : -2 + proximity * 2,
                scale: 1 + proximity * 0.03,
              }}
              transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
              className="relative w-[300px] sm:w-[365px] h-[410px] sm:h-[470px]"
              style={{ transformStyle: "preserve-3d" }}
            >
              {/* Deep warm table shadow */}
              <div
                className="absolute -inset-6 rounded-2xl bg-black/85 blur-2xl"
                style={{ transform: "translate(8px, 26px)" }}
              />

              {/* Red bookmark ribbon peeking out bottom-left (exact Image 4 detail!) */}
              <div
                className="absolute -bottom-5 left-12 w-5 h-10 bg-gradient-to-b from-[#9c2422] to-[#681414] shadow-lg z-0"
                style={{
                  clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 76%, 0 100%)",
                }}
              />

              {/* Visible stacked cream paper edges */}
              <div className="absolute inset-y-2.5 left-4 right-[-11px] rounded-r-md paper-edges shadow-lg border-r border-t border-b border-[#8c734e]/80" />
              <div className="absolute inset-x-4 bottom-[-10px] h-3.5 rounded-b-sm paper-edges-bottom border-b border-[#7a6342]/80" />

              {/* INTERIOR FIRST PAGE — ONLY mounted when cover physically swings open (prevents Safari/Chrome 3D bleed-through!) */}
              {isCoverOpen && (
                <div className="absolute inset-0 rounded-r-lg rounded-l-[4px] archival-paper shadow-paper overflow-hidden border border-[#a88e64] p-7 flex flex-col justify-between">
                  <div className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-[#2c1b10]/35 via-[#3f2919]/10 to-transparent" />
                  <div className="relative z-10">
                    <div className="text-center border-b border-dool-ink/25 pb-2.5">
                      <div className="font-serif text-lg font-bold text-dool-ink">
                        D.O.O.L.
                      </div>
                      <div className="font-mono text-[9px] tracking-[0.22em] text-dool-inkFaded uppercase">
                        SUBJECT REGISTRATION RECORD • FORM 001-A
                      </div>
                    </div>
                    <h2 className="mt-5 font-serif text-2xl leading-snug text-dool-ink font-semibold">
                      Before we can investigate other lives, we must establish yours.
                    </h2>
                    <p className="mt-2 font-serif italic text-sm text-dool-inkFaded">
                      &ldquo;Enter your email to resume an existing file or establish a new Subject Record.&rdquo;
                    </p>
                  </div>
                  <div className="relative z-10 flex items-center justify-between pt-4 border-t border-dool-ink/20 font-mono text-[10px] text-dool-burgundy">
                    <span>ANNEX R19 // INTAKE</span>
                    <span>FOLIO 00</span>
                  </div>
                </div>
              )}

              {/* WEATHERED LEATHER FRONT COVER — Hinges open around left spine */}
              <motion.div
                animate={{ rotateY: isCoverOpen ? -162 : 0 }}
                transition={{ duration: 1.05, ease: [0.28, 0.05, 0.22, 1] }}
                style={{
                  transformOrigin: "left center",
                  transformStyle: "preserve-3d",
                }}
                className="absolute inset-0 rounded-r-xl rounded-l-[5px] bg-[#2a170e] leather-cover shadow-book border-2 border-[#b88642]/55"
              >
                <div
                  className="absolute inset-0 p-6 sm:p-8 flex flex-col justify-between overflow-hidden rounded-r-xl rounded-l-[5px] bg-[#2a170e]"
                  style={{
                    backfaceVisibility: "hidden",
                    WebkitBackfaceVisibility: "hidden",
                    transform: "translateZ(2px)",
                  }}
                >
                  {/* Raised leather spine ridges */}
                  <div className="pointer-events-none absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-black/75 via-[#2e1a10]/70 to-transparent border-r border-[#c89650]/25">
                    {[16, 36, 62, 82].map((pct) => (
                      <div
                        key={pct}
                        className="absolute inset-x-0.5 h-2.5 bg-gradient-to-b from-[#d8a75c]/40 via-black/40 to-transparent"
                        style={{ top: `${pct}%` }}
                      />
                    ))}
                  </div>

                  {/* Riveted Antique Brass Corner Plates (Exact Image 4 Match!) */}
                  {[
                    "top-1.5 right-1.5 rounded-tr-lg border-t-[4px] border-r-[4px]",
                    "bottom-1.5 right-1.5 rounded-br-lg border-b-[4px] border-r-[4px]",
                    "top-1.5 left-1.5 rounded-tl-md border-t-[3px] border-l-[3px]",
                    "bottom-1.5 left-1.5 rounded-bl-md border-b-[3px] border-l-[3px]",
                  ].map((pos, i) => (
                    <span
                      key={i}
                      className={`pointer-events-none absolute h-9 w-9 border-[#dca858] shadow-inner ${pos}`}
                    />
                  ))}

                  {/* Gold Emblem & Embossed Title */}
                  <div className="relative z-10 pl-4 pt-1 flex flex-col items-center text-center">
                    <DoolEmblem size={64} glow={proximity > 0.3 || isUnlocked} />
                    <div className="mt-2 font-serif text-3xl sm:text-4xl font-bold tracking-[0.14em] text-[#fce4b4] drop-shadow-[0_3px_8px_rgba(0,0,0,0.9)]">
                      D.O.O.L.
                    </div>
                    <div className="mt-0.5 font-serif text-xs sm:text-[13px] tracking-[0.22em] text-[#e8c27f] uppercase">
                      THE DEPARTMENT OF OTHER LIVES
                    </div>
                  </div>

                  {/* Stark Red CLASSIFIED Stamp */}
                  <motion.div
                    animate={
                      stage === "turning_key" || stage === "snapped"
                        ? { scale: [1, 1.08, 1], rotate: [-7, -3, -7] }
                        : { scale: 1, rotate: -7 }
                    }
                    className="relative z-10 pl-4 flex flex-col items-center"
                  >
                    <Stamp
                      label="CLASSIFIED"
                      tone="crimson"
                      size="lg"
                      rotate={-6}
                      glow={proximity > 0.45 || isUnlocked}
                    />
                  </motion.div>

                  {/* Riveted Brass AUTHORIZATION REQUIRED Plaque (Exact Image 4!) */}
                  <div className="relative z-10 pl-4 pb-1 flex justify-center">
                    <div className="relative px-5 py-2 rounded-sm bg-gradient-to-b from-[#d9ad64] via-[#ab7d3a] to-[#744f1e] border border-[#f8dca0]/70 shadow-md text-center">
                      <span className="absolute top-1 left-1 h-1 w-1 rounded-full bg-[#3b250b]" />
                      <span className="absolute top-1 right-1 h-1 w-1 rounded-full bg-[#3b250b]" />
                      <span className="absolute bottom-1 left-1 h-1 w-1 rounded-full bg-[#3b250b]" />
                      <span className="absolute bottom-1 right-1 h-1 w-1 rounded-full bg-[#3b250b]" />
                      <div className="font-serif text-[11px] font-bold tracking-[0.2em] text-[#221409] uppercase leading-tight">
                        AUTHORIZATION
                        <br />
                        REQUIRED
                      </div>
                    </div>
                  </div>

                  {/* CHUNKY ROUND BRASS KEYHOLE CLASP */}
                  <div
                    ref={lockRef}
                    className="absolute right-[-6px] top-1/2 -translate-y-1/2 z-20 flex items-center"
                  >
                    <motion.div
                      animate={{
                        boxShadow:
                          proximity > 0.25 || isUnlocked
                            ? `0 0 ${26 + proximity * 26}px rgba(255, 212, 118, 0.92), inset 0 0 14px rgba(255, 232, 165, 0.8)`
                            : "0 8px 20px rgba(0, 0, 0, 0.9), inset 0 1px 2px rgba(255, 238, 195, 0.55)",
                        scale: proximity > 0.35 ? 1.12 : 1,
                      }}
                      className="h-20 w-20 rounded-full border-[3px] border-[#f4cb7d] bg-gradient-to-br from-[#e7bc70] via-[#9c6e32] to-[#533513] flex items-center justify-center"
                    >
                      <div className="flex flex-col items-center">
                        <div
                          className="h-4 w-4 rounded-full transition-colors duration-300"
                          style={{
                            backgroundColor:
                              proximity > 0.4 || isUnlocked ? "#fff0b3" : "#150d08",
                            boxShadow:
                              proximity > 0.4 || isUnlocked
                                ? "0 0 14px #ffe08a"
                                : "inset 0 2px 4px rgba(0,0,0,0.95)",
                          }}
                        />
                        <div
                          className="-mt-1 h-5 w-2.5 rounded-b-sm transition-colors duration-300"
                          style={{
                            backgroundColor:
                              proximity > 0.4 || isUnlocked ? "#fff0b3" : "#150d08",
                          }}
                        />
                      </div>
                    </motion.div>
                  </div>
                </div>

                {/* Back inside cover — ONLY rendered while cover is opening so mirrored text NEVER bleeds through! */}
                {isCoverOpen && (
                  <div
                    className="absolute inset-0 rounded-l-xl bg-[#24160e] border border-[#b28a55]/30 p-7 flex flex-col justify-between"
                    style={{
                      transform: "rotateY(180deg) translateZ(2px)",
                      backfaceVisibility: "hidden",
                      WebkitBackfaceVisibility: "hidden",
                    }}
                  >
                    <div className="border border-dool-gold/25 p-4 rounded-sm bg-black/25">
                      <div className="font-mono text-[10px] tracking-[0.22em] text-dool-gold uppercase">
                        EX LIBRIS // ANNEX R19
                      </div>
                      <p className="mt-2 font-serif italic text-xs text-dool-paper/80">
                        Property of the Department of Other Lives. Key signature verified.
                      </p>
                    </div>
                  </div>
                )}
              </motion.div>
            </motion.div>

            {/* ORNATE GOLD EMBLEM KEY RESTING RIGHT BESIDE THE BOOK ON THE WOOD DESK */}
            <motion.div
              ref={keyOriginRef}
              initial={{ opacity: 0, x: 20 }}
              animate={{
                opacity: isCoverOpen ? 0 : lampLit ? 1 : 0,
                x: lampLit ? 0 : 20,
              }}
              transition={{ duration: 0.95, delay: 0.35 }}
              className="mt-4 md:mt-0 md:absolute md:left-[calc(100%+36px)] md:top-[58%] md:-translate-y-1/2 z-40"
            >
              <motion.div
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                animate={{
                  x: keyOffset.x,
                  y: keyOffset.y,
                  rotate:
                    stage === "turning_key"
                      ? 90
                      : dragging
                        ? -10
                        : stage === "snapped"
                          ? 0
                          : 58,
                  scale: dragging ? 1.15 : stage === "turning_key" ? 0.94 : 1,
                }}
                transition={
                  dragging
                    ? { type: "tween", duration: 0.03 }
                    : { type: "spring", stiffness: 260, damping: 22 }
                }
                role="button"
                tabIndex={0}
                aria-label="Ornate gold D.O.O.L. key. Drag onto the book keyhole or press Enter to unlock."
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    triggerUnlockSequence();
                  }
                }}
                className={`relative touch-none select-none p-2 rounded-full ${
                  dragging ? "cursor-grabbing" : "cursor-grab"
                } focus:outline-none focus:ring-2 focus:ring-[#f4cb7d]`}
              >
                <svg
                  width="162"
                  height="78"
                  viewBox="0 0 184 88"
                  fill="none"
                  style={{
                    filter:
                      dragging || proximity > 0.25
                        ? "drop-shadow(0 18px 22px rgba(0,0,0,0.95)) drop-shadow(0 0 18px rgba(248,205,120,0.85))"
                        : "drop-shadow(6px 14px 12px rgba(0,0,0,0.92))",
                  }}
                >
                  <defs>
                    <linearGradient id="goldKeyGrad" x1="0" y1="6" x2="180" y2="80" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#FFF0BD" />
                      <stop offset="28%" stopColor="#DFAF58" />
                      <stop offset="56%" stopColor="#8E5F24" />
                      <stop offset="82%" stopColor="#F3CC78" />
                      <stop offset="100%" stopColor="#774E1B" />
                    </linearGradient>
                  </defs>
                  {/* Circular Medallion Bow with Eye Emblem */}
                  <circle cx="36" cy="44" r="27" fill="#1C120B" stroke="url(#goldKeyGrad)" strokeWidth="7" />
                  <circle cx="36" cy="44" r="18" stroke="#FCE09B" strokeOpacity="0.6" strokeWidth="1.8" />
                  <path d="M22 44 C28 34, 44 34, 50 44 C44 54, 28 54, 22 44 Z" stroke="#F6D485" strokeWidth="2" />
                  <circle cx="36" cy="44" r="3.5" fill="#F6D485" />
                  {/* Turned rings */}
                  <rect x="62" y="34" width="8" height="20" rx="3.5" fill="url(#goldKeyGrad)" />
                  <rect x="72" y="37" width="5" height="14" rx="2" fill="#FCE29F" />
                  {/* Heavy Gold Shaft */}
                  <rect x="76" y="38.5" width="94" height="11" rx="5.5" fill="url(#goldKeyGrad)" />
                  <line x1="79" y1="41.5" x2="165" y2="41.5" stroke="#FFF6D6" strokeOpacity="0.7" strokeWidth="1.8" />
                  {/* Ornate Key Teeth */}
                  <path
                    d="M134 49 H166 V72 H158 V60 H152 V69 H145 V58 H140 V71 H134 V49 Z"
                    fill="url(#goldKeyGrad)"
                  />
                </svg>
                {!dragging && !isUnlocked && (
                  <div className="mt-0.5 text-center font-mono text-[9px] tracking-[0.24em] uppercase text-[#fce0a3] drop-shadow">
                    DRAG KEY
                  </div>
                )}
              </motion.div>
            </motion.div>
          </div>

          {/* BOTTOM EXACT IMAGE 4 CTA: "A NEW FILE AWAITS." + Glowing Beveled Gold "UNLOCK THE FILE" */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{
              opacity: isCoverOpen ? 0 : lampLit ? 1 : 0,
              y: lampLit ? 0 : 12,
            }}
            transition={{ duration: 0.9, delay: 0.55 }}
            className="mt-7 flex flex-col items-center text-center"
          >
            <p className="font-serif text-sm sm:text-base tracking-[0.26em] uppercase text-[#f6e4c3] drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
              A NEW FILE AWAITS.
            </p>
            <p className="mt-1 font-serif italic text-xs sm:text-sm text-[#e8c996]/90 drop-shadow">
              Drag the gold key onto the keyhole — or click below to unlock.
            </p>

            <button
              type="button"
              onClick={triggerUnlockSequence}
              disabled={isUnlocked}
              className="mt-3.5 gold-bevel-btn px-10 py-3 rounded-sm font-serif text-base sm:text-lg tracking-[0.22em] uppercase font-bold disabled:opacity-45"
            >
              ✦ UNLOCK THE FILE ✦
            </button>
          </motion.div>
        </motion.div>
      </main>

      {/* Bottom-Right Circular Brass Audio Icon (Exact Image 4!) */}
      <div className="relative z-20 flex items-center justify-between px-6 pb-5">
        <span className="font-mono text-[10px] tracking-[0.24em] uppercase text-[#e6c99b]/75 drop-shadow">
          EVERY LIFE YOU COULD HAVE LIVED HAS A FILE.
        </span>
        <button
          type="button"
          onClick={toggleMute}
          aria-label={muted ? "Unmute sound" : "Mute sound"}
          className="h-10 w-10 rounded-full border-2 border-[#d4a55f]/70 bg-[#1b110b]/85 flex items-center justify-center text-[#f4cf89] hover:border-[#ffe2a3] shadow-lg transition-all"
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}
