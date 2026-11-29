"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, FileCheck2, Ghost, Stamp, X } from "lucide-react";
import { doolAudio } from "@/lib/audio";

export interface BureaucraticFormDef {
  code: string;
  title: string;
  subtitle: string;
  preamble: string;
  options: string[];
  stampWord: string;
}

export const UNHINGED_FORMS: BureaucraticFormDef[] = [
  {
    code: "FORM 44-B",
    title: "MANDATORY SPRITE RAM CONSERVATION BALLOT",
    subtitle: "ANNEX R19 // EMERGENCY MEMORY RECLAMATION NOTICE",
    preamble:
      "Notice: Your Fly.io Linux Sprite is currently hosting FIVE simultaneous alternate versions of your personality plus one unauthorized uncle hiding in /tmp. To free 128 MB of RAM before midnight, please sign below to nominate ONE branch for immediate pruning:",
    options: [
      "Prune my R09 'Perfect Life' self — their smugness uses 64MB alone.",
      "Prune my R14 Broker self before they sell my childhood on eBay.",
      "Prune ME (R01 Prime) — honestly one of the other guys might do a better job.",
      "Refuse to prune anyone; let Uncle Barnaby (U-99) eat the swap partition.",
    ],
    stampWord: "RAM BALLOT RECORDED",
  },
  {
    code: "FORM 77-G",
    title: "RETROACTIVE MULTIVERSE JEALOUSY AUDIT",
    subtitle: "DEPARTMENT OF OTHER LIVES // EMOTIONAL COMPLIANCE",
    preamble:
      "Statistical telemetry indicates that in Reality R09, an alternate version of you currently sleeps 8 hours a night, owns a sunlit conservatory, and never forgot their keys. Under Clause 19(c), declare your honest emotional status:",
    options: [
      "Mildly supportive (I am lying under oath).",
      "Deeply petty — please leak their tax return to Platform 12.",
      "Suspicious: nobody sleeps 8 hours without signing a cursed R14 lease.",
      "Actually I'm proud of them, please don't tell Watson I cried.",
    ],
    stampWord: "JEALOUSY NOTARIZED",
  },
  {
    code: "FORM 144-U",
    title: "UNPRUNABLE RELATIVE CONTAINMENT WAIVER",
    subtitle: "FLY SPRITE CHECKPOINT #14 // ANOMALY U-99 INCIDENT",
    preamble:
      "Despite fourteen consecutive `sprite restore` attempts, Anomaly U-99 ('Uncle Barnaby Vance') has once again materialized inside `/tmp/.gravy_meridian` holding a humming 144 Hz casserole. Select departmental policy:",
    options: [
      "Pull up a folding chair for Uncle Barnaby at The Convergence Table.",
      "Quarantine his casserole inside Vault Drawer 05 for forensic testing.",
      "Subscribe to his collapsed-timeline timeshare newsletter (against Watson's advice).",
      "Deny all blood relation and blame Reality R17.",
    ],
    stampWord: "WAIVER STAMPED",
  },
];

const HIJACKED_TAB_TITLES = [
  "(1) Don't close me — Alt #1 (R02)",
  "D.O.O.L. // Subject looked away...",
  "You're the alternate, not me.",
  "⚠ /home/sprite/annex-memory modified",
  "Uncle Barnaby left a voicemail (144 Hz)",
  "rm -rf /r01-prime (waiting for return)",
];

interface RealityBleedEngineProps {
  subjectName: string;
  bleedLevel: number; // 0 = off, 1 = uncanny (default), 2 = unhinged
  forcedFormIdx: number | null;
  onClearForcedForm: () => void;
  reversePruneActive: boolean;
  reversePruneCaller?: string;
  onFormSealed?: (receipt: {
    formCode: string;
    selectedOption: string;
    receiptStamp: string;
  }) => void;
  onJumpToSpriteDisk?: () => void;
}

export function RealityBleedEngine({
  subjectName,
  bleedLevel,
  forcedFormIdx,
  onClearForcedForm,
  reversePruneActive,
  reversePruneCaller,
  onFormSealed,
  onJumpToSpriteDisk,
}: RealityBleedEngineProps) {
  const [activeFormIdx, setActiveFormIdx] = useState<number | null>(null);
  const [selectedOption, setSelectedOption] = useState<string>("");
  const [sealing, setSealing] = useState(false);
  const [sealedReceipt, setSealedReceipt] = useState<string | null>(null);
  const [ghostToast, setGhostToast] = useState<{
    branch: string;
    message: string;
  } | null>(null);

  // Sync manual form trigger from Anomaly Lab
  useEffect(() => {
    if (forcedFormIdx !== null) {
      setActiveFormIdx(forcedFormIdx % UNHINGED_FORMS.length);
      setSelectedOption("");
      setSealedReceipt(null);
    }
  }, [forcedFormIdx]);

  // 1. FOURTH-WALL BROWSER TAB TITLE HIJACKING
  useEffect(() => {
    if (typeof document === "undefined") return;
    const baseTitle = "D.O.O.L. — The Department of Other Lives";
    if (bleedLevel <= 0) {
      document.title = baseTitle;
      return;
    }

    let idx = 0;
    const onVisibility = () => {
      if (document.hidden) {
        document.title = HIJACKED_TAB_TITLES[idx % HIJACKED_TAB_TITLES.length];
        idx += 1;
      } else {
        // Brief spooky 1.4s linger when returning so user catches it!
        window.setTimeout(() => {
          if (!document.hidden) document.title = baseTitle;
        }, 1400);
      }
    };

    document.addEventListener("visibilitychange", onVisibility);

    // If UNHINGED mode (bleedLevel === 2), also briefly glitch the tab title while looking!
    let timer: number | undefined;
    if (bleedLevel >= 2) {
      timer = window.setInterval(() => {
        if (!document.hidden) {
          document.title = HIJACKED_TAB_TITLES[idx % HIJACKED_TAB_TITLES.length];
          idx += 1;
          window.setTimeout(() => {
            if (!document.hidden) document.title = baseTitle;
          }, 3200);
        }
      }, 16_000);
    }

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      if (timer) window.clearInterval(timer);
      document.title = baseTitle;
    };
  }, [bleedLevel]);

  // 2. HAUNTED "UNSENT TYPING GHOST" TOASTS
  useEffect(() => {
    if (bleedLevel <= 0) return;
    const ghosts = [
      {
        branch: "R02",
        message: `Your R02 Alternate started typing to you… then deleted it into /home/sprite/annex-memory.`,
      },
      {
        branch: "U-99",
        message: `Anomaly U-99 (Uncle Barnaby) dropped a contraband note inside /tmp/.gravy_meridian.`,
      },
      {
        branch: "WATSON",
        message: `Watson quietly edited watson_private_psych_eval.txt on the Sprite disk.`,
      },
    ];
    let pointer = 0;
    const intervalMs = bleedLevel >= 2 ? 32_000 : 75_000;
    const timer = window.setInterval(() => {
      const next = ghosts[pointer % ghosts.length];
      pointer += 1;
      setGhostToast(next);
      window.setTimeout(() => setGhostToast(null), 9000);
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [bleedLevel]);

  // 3. ORGANIC BUREAUCRATIC POPUP (once per session after 95s if bleedLevel >= 1)
  useEffect(() => {
    if (bleedLevel <= 0) return;
    try {
      if (sessionStorage.getItem("dool_auto_form_44b_shown") === "1") return;
    } catch {
      return;
    }
    const delayMs = bleedLevel >= 2 ? 25_000 : 95_000;
    const timer = window.setTimeout(() => {
      try {
        sessionStorage.setItem("dool_auto_form_44b_shown", "1");
      } catch {
        // ignore
      }
      setActiveFormIdx((prev) => (prev === null ? 0 : prev));
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [bleedLevel]);

  const activeForm =
    activeFormIdx !== null ? UNHINGED_FORMS[activeFormIdx] : null;

  const closeForm = () => {
    setActiveFormIdx(null);
    setSelectedOption("");
    setSealedReceipt(null);
    onClearForcedForm();
  };

  const submitForm = async () => {
    if (!activeForm || !selectedOption || sealing) return;
    setSealing(true);
    doolAudio.playStampThud();
    try {
      const res = await fetch("/api/anomalies/form-audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          formCode: activeForm.code,
          formTitle: activeForm.title,
          selectedOption,
        }),
      });
      const data = await res.json();
      const stamp = data.receiptStamp || `SEALED-${activeForm.code}`;
      setSealedReceipt(stamp);
      onFormSealed?.({
        formCode: activeForm.code,
        selectedOption,
        receiptStamp: stamp,
      });
      window.setTimeout(() => {
        closeForm();
      }, 2100);
    } catch {
      setSealedReceipt(`SEALED-${activeForm.code}-LOCAL`);
      window.setTimeout(() => closeForm(), 1800);
    } finally {
      setSealing(false);
    }
  };

  return (
    <>
      {/* REVERSE-PRUNE RETALIATION BANNER (Overlay while page flips upside-down!) */}
      <AnimatePresence>
        {reversePruneActive && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[140] pointer-events-none flex items-center justify-center bg-[#33092c]/35 backdrop-blur-[1px]"
          >
            <div className="max-w-lg mx-4 rounded-xl border-2 border-[#ff5cf0] bg-[#160718]/95 px-6 py-5 text-center shadow-[0_0_60px_rgba(255,60,210,0.75)]">
              <div className="font-mono text-xs tracking-[0.26em] text-[#ff8bf5] uppercase animate-pulse flex items-center justify-center gap-2">
                <AlertTriangle className="h-4 w-4" />
                COUNTER-PRUNE RETALIATION DETECTED
                <AlertTriangle className="h-4 w-4" />
              </div>
              <div className="mt-2 font-serif text-xl font-bold text-white">
                {reversePruneCaller || "Your Alternate Self"} hijacked the Fly.io Sprite viewport!
              </div>
              <p className="mt-1 font-mono text-xs text-[#f0c7ff]">
                &ldquo;You think YOU hold the sprite checkpoint button, {subjectName}?!&rdquo; — Watson is pulling reality right-side up...
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* UNSENT TYPING GHOST TOAST */}
      <AnimatePresence>
        {ghostToast && (
          <motion.div
            initial={{ opacity: 0, x: -24, y: 12 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={{ opacity: 0, x: -24 }}
            className="fixed bottom-5 left-4 lg:left-[264px] z-[95] max-w-sm rounded-xl border-2 border-[#c879ff]/75 bg-[#1b0e24]/95 px-4 py-3 text-[#f6e3ff] shadow-[0_14px_40px_rgba(0,0,0,0.85)]"
          >
            <div className="flex items-start gap-2.5">
              <Ghost className="h-4 w-4 text-[#e29cff] shrink-0 mt-0.5 animate-bounce" />
              <div className="flex-1 min-w-0">
                <div className="font-mono text-[10px] tracking-[0.18em] text-[#e8a6ff] uppercase">
                  SPRITE DISK GHOST // {ghostToast.branch}
                </div>
                <p className="mt-0.5 font-serif text-xs leading-snug text-[#f9eeff]">
                  {ghostToast.message}
                </p>
                {onJumpToSpriteDisk && (
                  <button
                    type="button"
                    onClick={() => {
                      setGhostToast(null);
                      onJumpToSpriteDisk();
                    }}
                    className="mt-1.5 font-mono text-[10px] font-bold text-[#ffd67d] hover:underline uppercase"
                  >
                    Inspect Sprite Disk →
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setGhostToast(null)}
                className="text-[#c59bd8] hover:text-white"
                aria-label="Dismiss ghost notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MANDATORY BUREAUCRATIC FORM 44-B / 77-G / 144-U MODAL */}
      <AnimatePresence>
        {activeForm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[130] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
            onClick={closeForm}
          >
            <motion.div
              initial={{ scale: 0.92, rotate: -1.5, y: 20 }}
              animate={{ scale: 1, rotate: -0.4, y: 0 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-xl parchment-clipboard rounded-md p-6 border-4 border-[#6b3c1c] text-[#22160d] shadow-[0_30px_90px_rgba(0,0,0,0.9)]"
            >
              {/* Red Confidential Top Ribbon */}
              <div className="flex items-center justify-between border-b-2 border-[#7b2522] pb-2.5">
                <div>
                  <div className="font-mono text-[10px] tracking-[0.24em] text-[#8d2320] font-bold uppercase">
                    {activeForm.code} • MANDATORY BUREAUCRATIC INTERRUPT
                  </div>
                  <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#22140b] leading-tight mt-0.5">
                    {activeForm.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={closeForm}
                  className="h-8 w-8 rounded-full border border-[#7c5632] text-[#4b3019] hover:bg-[#d9c198] flex items-center justify-center shrink-0"
                  aria-label="Defer bureaucratic form"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-2 font-mono text-[10px] tracking-[0.18em] text-[#6d4e31] uppercase">
                {activeForm.subtitle}
              </div>

              <p className="mt-3 font-serif text-sm sm:text-[15px] leading-relaxed text-[#2b1b10] bg-[#e9d7b4]/75 p-3 rounded border border-[#966d40]/45">
                {activeForm.preamble}
              </p>

              <div className="mt-4 space-y-2">
                {activeForm.options.map((opt, idx) => {
                  const chosen = selectedOption === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={Boolean(sealedReceipt)}
                      onClick={() => {
                        doolAudio.playKeySnap();
                        setSelectedOption(opt);
                      }}
                      className={`w-full text-left px-3.5 py-2.5 rounded border-2 transition-all flex items-start gap-2.5 ${
                        chosen
                          ? "bg-[#7d2320] border-[#42100e] text-[#fff6e3] shadow-md"
                          : "bg-[#f8eed9] hover:bg-[#fff7e6] border-[#9b7245]/60 text-[#26170c]"
                      }`}
                    >
                      <span
                        className={`font-mono text-xs font-bold mt-0.5 ${
                          chosen ? "text-[#ffe094]" : "text-[#8a2623]"
                        }`}
                      >
                        [{String.fromCharCode(65 + idx)}]
                      </span>
                      <span className="font-serif text-sm leading-snug">{opt}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 pt-3 border-t border-[#8b6239]/40 flex flex-wrap items-center justify-between gap-3">
                <div className="font-mono text-[10px] text-[#6a4829]">
                  CARBON COPY WRITTEN TO: <span className="font-bold">/home/sprite/annex-memory/form_44b_ledger.log</span>
                  <br />
                  WARNING: Your Alternate Selves will read what you sign!
                </div>

                <button
                  type="button"
                  disabled={!selectedOption || sealing || Boolean(sealedReceipt)}
                  onClick={submitForm}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-[#8a1f1c] hover:bg-[#a62723] text-[#fff4de] font-mono text-xs font-bold uppercase tracking-wider border-2 border-[#4d1110] shadow-lg disabled:opacity-45 cursor-pointer"
                >
                  <Stamp className="h-4 w-4" />
                  {sealing ? "Sealing to Sprite..." : "Sign & Wax-Seal"}
                </button>
              </div>

              {/* Dramatic Crimson Wax Seal Overlay when stamped! */}
              <AnimatePresence>
                {sealedReceipt && (
                  <motion.div
                    initial={{ scale: 2.2, opacity: 0, rotate: -18 }}
                    animate={{ scale: 1, opacity: 1, rotate: -8 }}
                    className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#f4e4c4]/70 rounded-md"
                  >
                    <div className="border-4 border-[#9b1b18] px-6 py-4 rounded bg-[#fff2dc]/95 text-center shadow-2xl">
                      <div className="flex items-center justify-center gap-2 text-[#9b1b18] font-typewriter text-2xl font-bold tracking-widest uppercase">
                        <FileCheck2 className="h-6 w-6" />
                        {activeForm.stampWord}
                      </div>
                      <div className="mt-1 font-mono text-xs font-bold text-[#4a2617]">
                        {sealedReceipt} • BROADCAST TO ALL 5 ALTERNATES
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
