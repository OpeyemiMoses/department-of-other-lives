"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FileCheck2, Stamp, X } from "lucide-react";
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
    title: "Holiday Seating & Branch Reduction Ballot",
    subtitle: "Department of Other Lives · Domestic Affairs",
    preamble:
      "The dining room is over capacity. Before dessert is served, the Department requires you to nominate one version of yourself to lose their chair at next year's Thanksgiving:",
    options: [
      "Remove my R09 self, if they mention their ocean view one more time, I'm leaving.",
      "Remove my R14 self before they try to buy someone's childhood memories over pie.",
      "Remove me (R01), honestly, the horse version of me deserves the seat more.",
      "Keep everyone; squeeze in another folding chair for Uncle Barnaby.",
    ],
    stampWord: "BALLOT FILED",
  },
  {
    code: "FORM 77-G",
    title: "Annual Envy Disclosure",
    subtitle: "Department of Other Lives · Personal Records",
    preamble:
      "In at least one parallel reality, a version of you sleeps eight hours a night, owns better coats, and never regrets what they said in 2021. For the permanent record, how do you feel about them?",
    options: [
      "Happy for them (I am lying under oath).",
      "Deeply petty, I hope their turkey comes out dry.",
      "Suspicious. Nobody is that well-rested without hiding something.",
      "Honestly relieved that at least one of us figured it out.",
    ],
    stampWord: "DISCLOSURE SEALED",
  },
  {
    code: "FORM 12-U",
    title: "Uninvited Relative Waiver",
    subtitle: "Annex R19 · Storage Room Incident",
    preamble:
      "Uncle Barnaby has once again let himself in with a spare key and placed an unlabeled covered dish next to the cranberry sauce. Please indicate how the Department should proceed:",
    options: [
      "Let him stay at the table; he knows better gossip than Watson anyway.",
      "Move his dish quietly into the hallway and pretend nobody saw it.",
      "Ask him directly what happened in 1998.",
      "Deny all blood relation and blame Reality R17.",
    ],
    stampWord: "WAIVER RECORDED",
  },
];

const HIJACKED_TAB_TITLES = [
  "(1) Come back to the table",
  "D.O.O.L., You looked away",
  "Are you sure you're the original?",
  "A file was opened in the backroom",
  "Uncle Barnaby left a voicemail",
];

interface RealityBleedEngineProps {
  subjectName: string;
  bleedLevel: number; // 0 = off, 1 = subtle, 2 = frequent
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

  useEffect(() => {
    if (forcedFormIdx !== null) {
      setActiveFormIdx(forcedFormIdx % UNHINGED_FORMS.length);
      setSelectedOption("");
      setSealedReceipt(null);
    }
  }, [forcedFormIdx]);

  // 1. Quiet Browser Tab Title Shift when user switches away
  useEffect(() => {
    if (typeof document === "undefined") return;
    const baseTitle = "D.O.O.L., The Department of Other Lives";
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
        window.setTimeout(() => {
          if (!document.hidden) document.title = baseTitle;
        }, 1200);
      }
    };

    document.addEventListener("visibilitychange", onVisibility);

    let timer: number | undefined;
    if (bleedLevel >= 2) {
      timer = window.setInterval(() => {
        if (!document.hidden) {
          document.title = HIJACKED_TAB_TITLES[idx % HIJACKED_TAB_TITLES.length];
          idx += 1;
          window.setTimeout(() => {
            if (!document.hidden) document.title = baseTitle;
          }, 2800);
        }
      }, 22_000);
    }

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      if (timer) window.clearInterval(timer);
      document.title = baseTitle;
    };
  }, [bleedLevel]);

  // 2. Subtle Unsent Draft Notice (Calm mahogany card, no bouncing icons)
  useEffect(() => {
    if (bleedLevel <= 0) return;
    const ghosts = [
      {
        branch: "R02",
        message: "Your R02 self started writing you a message, then deleted it.",
      },
      {
        branch: "Backroom",
        message: "Uncle Barnaby taped a note inside the backroom cabinet.",
      },
      {
        branch: "Watson",
        message: "Watson quietly updated his private notes about you.",
      },
    ];
    let pointer = 0;
    const intervalMs = bleedLevel >= 2 ? 42_000 : 95_000;
    const timer = window.setInterval(() => {
      const next = ghosts[pointer % ghosts.length];
      pointer += 1;
      setGhostToast(next);
      window.setTimeout(() => setGhostToast(null), 8000);
    }, intervalMs);

    return () => window.clearInterval(timer);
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
      const stamp = data.receiptStamp || `${activeForm.code}-FILED`;
      setSealedReceipt(stamp);
      onFormSealed?.({
        formCode: activeForm.code,
        selectedOption,
        receiptStamp: stamp,
      });
      window.setTimeout(() => {
        closeForm();
      }, 1900);
    } catch {
      setSealedReceipt(`${activeForm.code}-FILED`);
      window.setTimeout(() => closeForm(), 1700);
    } finally {
      setSealing(false);
    }
  };

  return (
    <>
      {/* REVERSE-PRUNE RETALIATION BANNER (Antique crimson & mahogany, zero neon) */}
      <AnimatePresence>
        {reversePruneActive && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[140] pointer-events-none flex items-center justify-center bg-[#120906]/55 backdrop-blur-[1px]"
          >
            <div className="max-w-md mx-4 rounded-lg border border-[#c59b57]/60 bg-[#1c120c]/96 px-7 py-6 text-center shadow-2xl">
              <div className="font-mono text-[11px] tracking-[0.22em] text-[#d67b75] uppercase">
                Branch Pushback
              </div>
              <div className="mt-2 font-serif text-xl font-bold text-[#f7ebd4]">
                {reversePruneCaller || "Your alternate self"} refused to be pruned.
              </div>
              <p className="mt-2 text-sm text-[#ccb89c] leading-relaxed">
                &ldquo;Not so fast, {subjectName}. You don&apos;t get to decide which one of us stays.&rdquo;, Watson is steadying the room...
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* QUIET BACKROOM ACTIVITY NOTICE - Positioned bottom-right away from Watson */}
      <AnimatePresence>
        {ghostToast && (
          <motion.div
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 16 }}
            className="fixed bottom-5 right-5 z-[95] max-w-sm rounded-md border border-[#b8925a]/45 bg-[#1c130d]/96 px-5 py-4 text-[#f5e7ce] shadow-xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="font-mono text-[10px] tracking-[0.18em] text-[#c7a169] uppercase">
                  {ghostToast.branch}
                </div>
                <p className="font-serif text-sm leading-snug text-[#f2e4ca]">
                  {ghostToast.message}
                </p>
                {onJumpToSpriteDisk && (
                  <button
                    type="button"
                    onClick={() => {
                      setGhostToast(null);
                      onJumpToSpriteDisk();
                    }}
                    className="pt-1 text-xs font-mono text-[#d8ad64] hover:underline cursor-pointer"
                  >
                    Open Backroom Files →
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setGhostToast(null)}
                className="text-[#9e8970] hover:text-[#f5e7ce]"
                aria-label="Dismiss notice"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* VINTAGE PAPERWORK MODAL */}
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
              initial={{ scale: 0.96, y: 14 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-xl rounded-md bg-[#f4ead6] border-2 border-[#7d5a34] p-7 text-[#22170f] shadow-2xl"
            >
              <div className="flex items-start justify-between border-b border-[#8f6c43]/40 pb-4">
                <div>
                  <div className="font-mono text-[10px] tracking-[0.22em] text-[#7d221f] uppercase">
                    {activeForm.code} · {activeForm.subtitle}
                  </div>
                  <h2 className="font-serif text-2xl font-bold text-[#1f150e] mt-1">
                    {activeForm.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={closeForm}
                  className="h-8 w-8 rounded border border-[#967349]/50 text-[#5c4229] hover:bg-[#e5d5b6] flex items-center justify-center shrink-0 cursor-pointer"
                  aria-label="Close form"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-4 font-serif text-[15px] leading-relaxed text-[#382718]">
                {activeForm.preamble}
              </p>

              <div className="mt-5 space-y-2.5">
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
                      className={`w-full text-left px-4 py-3 rounded-md border transition-colors flex items-start gap-3 cursor-pointer ${
                        chosen
                          ? "bg-[#7d221f] border-[#521412] text-[#fdf3e1]"
                          : "bg-[#faf3e4] hover:bg-[#fffaf0] border-[#a88252]/55 text-[#22170f]"
                      }`}
                    >
                      <span
                        className={`font-mono text-xs mt-0.5 ${
                          chosen ? "text-[#f2d091]" : "text-[#7d221f]"
                        }`}
                      >
                        {String.fromCharCode(65 + idx)}.
                      </span>
                      <span className="font-serif text-sm leading-relaxed">
                        {opt}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 pt-4 border-t border-[#8f6c43]/30 flex flex-wrap items-center justify-between gap-4">
                <span className="text-xs text-[#694d32]">
                  Saved to Backroom Files, your other selves will see what you chose.
                </span>

                <button
                  type="button"
                  disabled={!selectedOption || sealing || Boolean(sealedReceipt)}
                  onClick={submitForm}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#7d221f] hover:bg-[#962a26] text-[#fdf3e1] font-serif text-sm font-semibold disabled:opacity-40 cursor-pointer"
                >
                  <Stamp className="h-4 w-4" />
                  {sealing ? "Filing..." : "Sign & File"}
                </button>
              </div>

              <AnimatePresence>
                {sealedReceipt && (
                  <motion.div
                    initial={{ scale: 1.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#f4ead6]/80 rounded-md"
                  >
                    <div className="border-2 border-[#7d221f] px-6 py-4 rounded-sm bg-[#fbf4e6] text-center shadow-xl -rotate-3">
                      <div className="flex items-center justify-center gap-2 text-[#7d221f] font-typewriter text-xl font-bold tracking-widest uppercase">
                        <FileCheck2 className="h-5 w-5" />
                        {activeForm.stampWord}
                      </div>
                      <div className="mt-1 font-mono text-[11px] text-[#5c4028]">
                        {sealedReceipt}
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
