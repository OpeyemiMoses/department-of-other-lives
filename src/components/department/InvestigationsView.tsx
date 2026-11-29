"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  FileWarning,
  Flashlight,
  Gavel,
  Link2,
  Lightbulb,
  RotateCw,
  Send,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { Stamp } from "@/components/ui/Stamp";
import { RedactedText } from "@/components/ui/RedactedText";
import {
  IllustratedPortrait,
  PortraitVariant,
} from "@/components/art/IllustratedPortrait";
import { useSceneTransition } from "@/components/motion/SceneTransitionEngine";
import { doolAudio } from "@/lib/audio";

interface EvidenceItem {
  id: string;
  code: string;
  title: string;
  evidenceType: string;
  realityCode: string;
  summary: string;
  inspectableDetails: {
    issuer?: string;
    dateStamped?: string;
    inkAnalysis?: string;
    annotations?: string[];
  };
  hiddenClue: string;
  redactionText?: string | null;
  isClassified: boolean;
}

interface WitnessItem {
  id: string;
  code: string;
  name: string;
  role: string;
  realityCode: string;
  biography: string;
}

interface DecisionOption {
  key: string;
  label: string;
  summary: string;
  consequence: string;
  worldImpactTag: string;
}

interface CaseItem {
  id: string;
  code: string;
  isPersonal?: boolean;
  title: string;
  subtitle: string;
  classification: string;
  priority: string;
  summary: string;
  openingBrief: string;
  connectedRealities: string[];
  decisionOptions: DecisionOption[];
  evidence: EvidenceItem[];
  witnesses: WitnessItem[];
  subjectCase: {
    status: string;
    progress: number;
    discoveredEvidenceIds: string[];
    interviewedWitnessIds: string[];
    boardLinks: Array<{ from: string; to: string }>;
    notes: string;
    outcomeSummary?: string | null;
  } | null;
  decision: {
    optionKey: string;
    choiceLabel: string;
    consequenceSummary: string;
    worldImpactTag: string;
  } | null;
}

interface InvestigationsViewProps {
  onWatsonProactive: (opts: {
    eventType: "INSPECT_EVIDENCE" | "CASE_DECISION";
    eventDetail: string;
    caseCode: string;
    realityCode?: string;
  }) => void;
  onMinimizeWatson?: () => void;
  onAwardShard?: (sourceId: string, label: string) => void;
}

const WITNESS_VARIANTS: PortraitVariant[] = [
  "witness-0",
  "witness-1",
  "witness-2",
  "witness-3",
];

interface CaseDeductionPuzzle {
  question: string;
  options: Array<{ id: string; text: string; correct: boolean; feedback: string }>;
  killerQuestion: string;
}

const CASE_DEDUCTIONS: Record<string, CaseDeductionPuzzle> = {
  "CASE-001": {
    question:
      "FORENSIC CONTRADICTION: Arthur Vance has two Death Certificates (May in R01, November in R02) bearing the exact same hairline pen scratch. What actually happened?",
    options: [
      {
        id: "a",
        text: "Two unrelated twins happened to die six months apart in neighboring worlds.",
        correct: false,
        feedback:
          "Watson: 'Look closer at the UV ink analysis — the same fountain pen nib scratch appears on BOTH certificates. That's no coincidence!'",
      },
      {
        id: "b",
        text: "One Department clerk crossed realities to stage two deaths so Vance could slip into R09 alive.",
        correct: true,
        feedback:
          "DEDUCTION CONFIRMED! Same pen nib + 1989 burgundy ink proves an inside cross-reality forgery — Arthur Vance is still alive in R09!",
      },
      {
        id: "c",
        text: "A printing press jammed and duplicated the May R01 document.",
        correct: false,
        feedback:
          "Watson: 'A jammed press can't change the date from May 14 to November 02 — nor move the signature into R02!'",
      },
    ],
    killerQuestion:
      "I cracked the ink forgery — both certificates came from the same pen nib. Where is Arthur Vance hiding in R09?",
  },
  "CASE-002": {
    question:
      "FORENSIC CONTRADICTION: Your R12 alternate self vanished from Platform 12 at midnight, yet their memories are surfacing inside R14. Where did the train go?",
    options: [
      {
        id: "a",
        text: "The midnight train was rerouted into R14's Meridian Exchange Vault 7 to lease their biography.",
        correct: true,
        feedback:
          "DEDUCTION CONFIRMED! The smudged Vault 7 escrow receipt & 144 Hz Empty Earth spike prove R12 memories are being brokered in R14!",
      },
      {
        id: "b",
        text: "Platform 12 simply flooded and washed the physical index cards away.",
        correct: false,
        feedback:
          "Watson: 'Floodwater doesn't transfer someone's childhood memories into a leaseholder's dreams in Reality R14!'",
      },
      {
        id: "c",
        text: "They retired voluntarily and deleted their own file from the registry.",
        correct: false,
        feedback:
          "Watson: 'Check the graphite rubbing left on Seat 7B — nobody leaves an urgent keyhole warning if they retired peacefully!'",
      },
    ],
    killerQuestion:
      "I traced the Platform 12 manifest straight to Vault 7 in R14. Who authorized leasing my R12 self's memories?",
  },
  "CASE-003": {
    question:
      "FORENSIC CONTRADICTION: Form 000-Z carries YOUR subject file stamped in 1989 — decades before you unlocked the Evidence Book. Who placed it there?",
    options: [
      {
        id: "a",
        text: "A clerical calendar typo accidentally printed 1989 instead of this year.",
        correct: false,
        feedback:
          "Watson: 'Iron-gall ink ages chemically — UV spectrometry proved that paper genuinely sat in Annex R19 for 37 years!'",
      },
      {
        id: "b",
        text: "Elena Kestrel smuggled your pre-dated file and brass key out of pruned Reality R18 to lead you to R20.",
        correct: true,
        feedback:
          "DEDUCTION CONFIRMED! Elena Kestrel's 1989 burgundy flourish matches R18's final night — the Evidence Book was sent directly to YOU!",
      },
      {
        id: "c",
        text: "Your R09 alternate self mailed it to R01 as a prank.",
        correct: false,
        feedback:
          "Watson: 'R09 has zero access to burgundy Director ink or Annex R19 stamps. Think back to the 1989 pruning of R18!'",
      },
    ],
    killerQuestion:
      "I found Elena Kestrel's 1989 burgundy flourish on Form 000-Z under UV light. Why was the brass key sent specifically to me?",
  },
  "CASE-004": {
    question:
      "PERSONAL HOMICIDE CONTRADICTION: Your fingerprints and phone number are at the R06 scene — yet UV audio analysis proves you were asleep in R01. Who actually ordered the dinner for six?",
    options: [
      {
        id: "a",
        text: "You sleepwalked across dimensions and forgot you committed murder.",
        correct: false,
        feedback:
          "Watson: 'Two separate heartbeats were captured on the 2:41 AM wiretap — someone cloned your voice.'",
      },
      {
        id: "b",
        text: "Your smug R09 self stamped the back of the check to cut down memory leaks into their perfect life.",
        correct: true,
        feedback:
          "DEDUCTION CONFIRMED! R09's hidden UV seal on the dinner check matches the ash on the autopsy margin — now confront your own alternate selves!",
      },
      {
        id: "c",
        text: "Uncle Barnaby ate the sixth meal by mistake.",
        correct: false,
        feedback:
          "Watson: 'Barnaby left the silver coin tip, yes — but look under UV light on the back of SELF-4C.'",
      },
    ],
    killerQuestion:
      "I found your private UV seal on the back of the R06 dinner check and two heartbeats on the 2:41 AM call. Did you kill our R06 self to frame me?",
  },
  "CASE-005": {
    question:
      "IDENTITY BREACH AUDIT: Your dossier contains a vivid childhood memory of a yellow bicycle you never actually owned. Why was it planted?",
    options: [
      {
        id: "a",
        text: "An alternate self is leasing your Tuesday mornings and swapping memories so you stop fighting the takeover.",
        correct: true,
        feedback:
          "DEDUCTION CONFIRMED! The UV note on the yellow-bicycle card proves an alternate has been taking shifts inside your actual life.",
      },
      {
        id: "b",
        text: "You simply forgot owning a yellow bicycle at age nine.",
        correct: false,
        feedback:
          "Watson: 'Your reflection blinked 0.4 seconds late on Thursday morning and mouthed three words. That isn't forgetfulness.'",
      },
      {
        id: "c",
        text: "A Department clerk pasted someone else's childhood into your folder by accident.",
        correct: false,
        feedback:
          "Watson: 'Check the second coffee receipt under UV light — someone signed YOUR cursive nine miles away four minutes later.'",
      },
    ],
    killerQuestion:
      "My reflection blinked late on Thursday and there's a planted memory of a yellow bicycle in my head. Which one of you has been taking shifts in my life?",
  },
  "CASE-006": {
    question:
      "TEMPORAL DINING LOOP: Six Polaroids of tonight's exact Thanksgiving exist from 1994 through tomorrow, with one fewer version of you each time — and Barnaby never ages. Who is Uncle Barnaby?",
    options: [
      {
        id: "a",
        text: "An ordinary eccentric uncle who simply uses really good moisturizer.",
        correct: false,
        feedback:
          "Watson: 'Nobody stays the exact same age across thirty-two years while their wristwatch twitches backward.'",
      },
      {
        id: "b",
        text: "He isn't your uncle — he is the sole survivor of Dinner #1 in 1994, still holding onto his chair.",
        correct: true,
        feedback:
          "DEDUCTION CONFIRMED! The UV engraving inside Barnaby's stopped 8:47 PM watch reveals the truth — now decide whether to break the loop tonight!",
      },
      {
        id: "c",
        text: "A hired actor the Department rents every November.",
        correct: false,
        feedback:
          "Watson: 'Shine the UV lamp inside the stopped wristwatch (SELF-6B) — the answer is engraved inside the lid.'",
      },
    ],
    killerQuestion:
      "I saw all six Polaroids going back to 1994 and what's engraved inside Barnaby's 8:47 PM watch. Who is losing their chair tonight?",
  },
};

export function InvestigationsView({
  onWatsonProactive,
  onMinimizeWatson,
  onAwardShard,
}: InvestigationsViewProps) {
  const { triggerTransition } = useSceneTransition();
  const [cases, setCases] = useState<CaseItem[]>([]);
  const [activeCase, setActiveCase] = useState<CaseItem | null>(null);
  const [inspectingEv, setInspectingEv] = useState<EvidenceItem | null>(null);
  const [evTilt, setEvTilt] = useState(0);
  const [uvMode, setUvMode] = useState(false);
  const [uvSpot, setUvSpot] = useState({ x: 50, y: 50 });
  const [uvLoggedCodes, setUvLoggedCodes] = useState<string[]>([]);
  const [solvedDeductions, setSolvedDeductions] = useState<Record<string, boolean>>({});
  const [deductionFeedback, setDeductionFeedback] = useState<{
    caseCode: string;
    ok: boolean;
    text: string;
  } | null>(null);
  const [linkSource, setLinkSource] = useState<string | null>(null);
  const [activeWitness, setActiveWitness] = useState<WitnessItem | null>(null);
  const [witnessMessages, setWitnessMessages] = useState<
    Array<{ id: string; sender: string; content: string }>
  >([]);
  const [witnessDraft, setWitnessDraft] = useState("");
  const [witnessBusy, setWitnessBusy] = useState(false);
  const [decidingKey, setDecidingKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const loadCases = async (keepCode?: string) => {
    const res = await fetch("/api/investigations");
    const data = await res.json();
    if (data.cases) {
      setCases(data.cases);
      if (keepCode) {
        const updated = data.cases.find((c: CaseItem) => c.code === keepCode);
        if (updated) setActiveCase(updated);
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    loadCases();
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [witnessMessages, witnessBusy]);

  const openCaseFile = (c: CaseItem) => {
    triggerTransition(
      {
        kind: "book-open",
        code: c.code,
        title: c.title,
        subtitle: "Illuminating Corkboard Evidence & Witness Dossiers...",
      },
      () => {
        setActiveCase(c);
        setActiveWitness(null);
      }
    );
  };

  const inspectEvidence = async (ev: EvidenceItem) => {
    if (!activeCase) return;
    setInspectingEv(ev);
    setEvTilt(0);
    setUvMode(false);
    doolAudio.playPageTurn();

    const res = await fetch(`/api/investigations/${activeCase.code}/evidence`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ evidenceCode: ev.code }),
    });
    const data = await res.json();
    if (res.ok) {
      await loadCases(activeCase.code);
      if (data.newlyDiscovered) {
        onWatsonProactive({
          eventType: "INSPECT_EVIDENCE",
          eventDetail: `${ev.title}: ${ev.hiddenClue}`,
          caseCode: activeCase.code,
          realityCode: ev.realityCode,
        });
      }
    }
  };

  const connectEvidencePin = async (targetCode: string) => {
    if (!activeCase) return;
    if (!linkSource) {
      setLinkSource(targetCode);
      return;
    }
    if (linkSource === targetCode) {
      setLinkSource(null);
      return;
    }
    doolAudio.playStampThud();
    await fetch(`/api/investigations/${activeCase.code}/evidence`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        evidenceCode: linkSource,
        linkToEvidenceCode: targetCode,
      }),
    });
    setLinkSource(null);
    await loadCases(activeCase.code);
  };

  const openWitness = async (w: WitnessItem) => {
    onMinimizeWatson?.();
    setActiveWitness(w);
    setWitnessMessages([]);
    const res = await fetch(`/api/characters/${w.id}/chat`);
    const data = await res.json();
    if (Array.isArray(data.conversation?.messages) && data.conversation.messages.length > 0) {
      setWitnessMessages(data.conversation.messages);
    } else {
      setWitnessMessages([
        {
          id: `wit-intro-${w.id}`,
          sender: "CHARACTER",
          content: `I shouldn't even be speaking to someone from the Department... but since you're investigating ${activeCase?.title}, ask your questions quickly.`,
        },
      ]);
    }
  };

  const sendWitnessMessage = async (
    text: string,
    presentedEvidence?: { code: string; title: string; summary: string }
  ) => {
    if (!activeWitness || !text.trim() || witnessBusy) return;
    const trimmed = text.trim();
    const tempId = `temp-${Date.now()}`;
    setWitnessBusy(true);
    setWitnessDraft("");
    if (presentedEvidence) {
      doolAudio.playStampThud();
    }
    setWitnessMessages((prev) => [
      ...prev,
      {
        id: tempId,
        sender: "SUBJECT",
        content: presentedEvidence
          ? `[PRESENTS ${presentedEvidence.code}: ${presentedEvidence.title}] ${trimmed}`
          : trimmed,
      },
    ]);

    try {
      const res = await fetch(`/api/characters/${activeWitness.id}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          presentedEvidence: presentedEvidence ?? null,
        }),
      });
      const data = await res.json();
      if (res.ok && data.userMessage && data.characterMessage) {
        setWitnessMessages((prev) => [
          ...prev.filter((m) => m.id !== tempId),
          {
            ...data.userMessage,
            content: presentedEvidence
              ? `[PRESENTS ${presentedEvidence.code}: ${presentedEvidence.title}] ${data.userMessage.content}`
              : data.userMessage.content,
          },
          data.characterMessage,
        ]);
        if (activeCase) await loadCases(activeCase.code);
      }
    } finally {
      setWitnessBusy(false);
    }
  };

  const submitCaseRuling = async (opt: DecisionOption) => {
    if (!activeCase || decidingKey) return;
    setDecidingKey(opt.key);
    doolAudio.playStampThud();
    try {
      const res = await fetch(`/api/investigations/${activeCase.code}/decide`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ optionKey: opt.key }),
      });
      if (res.ok) {
        doolAudio.playKeyUnlock();
        onAwardShard?.(
          `case-${activeCase.code}`,
          `Sealed Verdict on ${activeCase.code}: ${opt.label}`
        );
        await loadCases(activeCase.code);
        onWatsonProactive({
          eventType: "CASE_DECISION",
          eventDetail: `${activeCase.code}: ${opt.label}`,
          caseCode: activeCase.code,
        });
      }
    } finally {
      setDecidingKey(null);
    }
  };

  if (loading) {
    return (
      <div className="p-12 text-center font-serif text-xl text-[#f4cf89]">
        Loading Priority Case Cabinet...
      </div>
    );
  }

  /* === WITNESS INTERVIEW VIEW WITH RAZOR-SHARP PORTRAIT + LIVE PRESENT EVIDENCE === */
  if (activeCase && activeWitness) {
    const wIdx = Math.max(
      0,
      activeCase.witnesses.findIndex((w) => w.id === activeWitness.id)
    );
    const witnessVariant = WITNESS_VARIANTS[wIdx % WITNESS_VARIANTS.length];

    return (
      <div className="space-y-4 pb-24">
        <button
          type="button"
          onClick={() => setActiveWitness(null)}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#2b1a10]/90 border border-[#d6a65d]/70 font-serif text-sm text-[#fce4b4]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to {activeCase.code} Evidence Corkboard
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-6 items-start">
          <div className="wood-panel rounded-2xl overflow-hidden">
            <IllustratedPortrait
              variant={witnessVariant}
              name={activeWitness.name}
              realityCode={activeWitness.realityCode}
              className="w-full h-80"
            />
            <div className="p-4">
              <div className="font-mono text-[10px] text-[#f2c472] uppercase">
                WITNESS INTERVIEW // {activeWitness.realityCode}
              </div>
              <h2 className="font-serif text-2xl font-bold text-white">
                {activeWitness.name}
              </h2>
              <p className="font-serif italic text-sm text-[#dec59c]">
                {activeWitness.role}
              </p>
              <p className="mt-2 text-xs text-[#cbb089]">
                {activeWitness.biography}
              </p>
            </div>
          </div>

          <div className="wood-panel rounded-2xl flex flex-col min-h-[540px] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#b58443]/40 bg-[#2b1a10]">
              <div className="font-mono text-[10px] text-[#f2c472] uppercase">
                {activeCase.code} — {activeCase.title}
              </div>
              <div className="font-serif text-xl font-bold text-[#fff4de]">
                Witness Cross-Examination: {activeWitness.name}
              </div>
              {/* Quick Present Case Evidence Bar */}
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {activeCase.evidence.map((ev) => (
                  <button
                    key={ev.code}
                    type="button"
                    disabled={witnessBusy}
                    onClick={() =>
                      sendWitnessMessage(
                        `Explain ${ev.title} (${ev.code})!`,
                        {
                          code: ev.code,
                          title: ev.title,
                          summary: ev.hiddenClue || ev.summary,
                        }
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#5a221d] hover:bg-[#7d2e27] border border-[#e4ad59] text-[10px] font-mono text-[#ffe9b8] transition"
                  >
                    <FileWarning className="h-3 w-3" />
                    Present {ev.code}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[320px]">
              {witnessMessages.map((m) => (
                <div
                  key={m.id}
                  className={`max-w-[88%] rounded-2xl p-3.5 ${
                    m.sender === "SUBJECT"
                      ? "ml-auto bg-[#6a3c20] border border-[#d6a65d]/65 text-[#fff4de] text-sm"
                      : "bg-[#faf0dc] border-2 border-[#8b5d31] text-[#22160d] font-serif text-[16px]"
                  }`}
                >
                  {m.content}
                </div>
              ))}
              {witnessBusy && (
                <div className="inline-flex items-center gap-2 rounded-2xl bg-[#faf0dc]/90 px-4 py-2 text-xs font-serif italic text-[#5c3d22]">
                  <Sparkles className="h-3.5 w-3.5 animate-spin text-dool-burgundy" />
                  {activeWitness.name} is answering...
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            <div className="p-4 border-t border-[#b58443]/40 bg-black/40 space-y-2.5">
              <div className="space-y-1.5">
                {[
                  ...(CASE_DEDUCTIONS[activeCase.code] &&
                  solvedDeductions[activeCase.code]
                    ? [CASE_DEDUCTIONS[activeCase.code].killerQuestion]
                    : []),
                  "Where did you actually see him last?",
                  "Who else was in the room when that document was signed?",
                  "Be straight with me — what are you afraid of in Annex R19?",
                ].map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={witnessBusy}
                    onClick={() => sendWitnessMessage(q)}
                    className="w-full text-left px-4 py-2 rounded-full bg-[#faf0dc] hover:brightness-105 border border-[#8e6236] text-xs sm:text-sm font-serif font-semibold text-[#22160d]"
                  >
                    💬 &ldquo;{q}&rdquo;
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendWitnessMessage(witnessDraft);
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={witnessDraft}
                  onChange={(e) => setWitnessDraft(e.target.value)}
                  disabled={witnessBusy}
                  placeholder={`Ask ${activeWitness.name}...`}
                  className="flex-1 rounded-full bg-[#1a110b] border-2 border-[#c89652]/65 px-4 py-2 text-sm text-[#fff4de] focus:outline-none focus:border-[#ffe09e]"
                />
                <button
                  type="submit"
                  disabled={witnessBusy || !witnessDraft.trim()}
                  className="gold-bevel-btn px-5 py-2 rounded-full font-serif text-sm font-bold disabled:opacity-40"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* === FULL DETECTIVE INVESTIGATION SUITE: CHECKLIST + CORKBOARD + DEDUCTION PUZZLE + UV LAB === */
  if (activeCase) {
    const discovered = Array.isArray(activeCase.subjectCase?.discoveredEvidenceIds)
      ? activeCase.subjectCase!.discoveredEvidenceIds
      : [];
    const boardLinks = Array.isArray(activeCase.subjectCase?.boardLinks)
      ? activeCase.subjectCase!.boardLinks
      : [];
    const interviewed = Array.isArray(activeCase.subjectCase?.interviewedWitnessIds)
      ? activeCase.subjectCase!.interviewedWitnessIds
      : [];
    const puzzle = CASE_DEDUCTIONS[activeCase.code];
    const deductionCracked = Boolean(solvedDeductions[activeCase.code]);
    const effectiveProgress = Math.min(
      100,
      (activeCase.subjectCase?.progress ?? 10) +
        (deductionCracked ? 25 : 0) +
        (uvLoggedCodes.filter((c) => activeCase.evidence.some((e) => e.code === c)).length * 5)
    );

    const handlePickDeduction = (
      opt: CaseDeductionPuzzle["options"][number]
    ) => {
      if (opt.correct) {
        doolAudio.playKeyUnlock();
        setSolvedDeductions((p) => ({ ...p, [activeCase.code]: true }));
        setDeductionFeedback({
          caseCode: activeCase.code,
          ok: true,
          text: opt.feedback,
        });
        onWatsonProactive({
          eventType: "INSPECT_EVIDENCE",
          eventDetail: `Cracked the central contradiction in ${activeCase.code}: ${opt.text}`,
          caseCode: activeCase.code,
        });
      } else {
        doolAudio.playPageTurn();
        setDeductionFeedback({
          caseCode: activeCase.code,
          ok: false,
          text: opt.feedback,
        });
      }
    };

    return (
      <div className="space-y-5 pb-24">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setActiveCase(null)}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#2b1a10]/90 border border-[#d6a65d]/70 font-serif text-sm text-[#fce4b4]"
          >
            <ArrowLeft className="h-4 w-4" />
            Return to All 3 Cases
          </button>

          <div className="flex items-center gap-2">
            <span className="font-mono text-xs px-3.5 py-1 rounded-full bg-black/65 border border-[#d6a65d]/65 text-[#ffe3a3]">
              CASE TRUTH: <strong>{effectiveProgress}%</strong>
            </span>
          </div>
        </div>

        {/* 5-STEP LIVE DETECTIVE INVESTIGATION CHECKLIST */}
        <div className="wood-panel rounded-xl px-4 py-3 grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px] font-mono">
          {[
            { label: `1. UV Forensics (${discovered.length}/${activeCase.evidence.length})`, done: discovered.length >= Math.min(2, activeCase.evidence.length) },
            { label: `2. Pin Red String (${boardLinks.length})`, done: boardLinks.length >= 1 },
            { label: "3. Crack Contradiction", done: deductionCracked },
            { label: `4. Cross-Examine (${interviewed.length})`, done: interviewed.length >= 1 },
            { label: "5. Seal Verdict 🔑", done: Boolean(activeCase.decision) },
          ].map((step) => (
            <div
              key={step.label}
              className={`px-2.5 py-2 rounded-lg border text-center ${
                step.done
                  ? "bg-emerald-950/65 border-emerald-400/65 text-emerald-200 font-bold"
                  : "bg-black/40 border-[#b58443]/35 text-[#dec59c]"
              }`}
            >
              {step.done ? "✓ " : "○ "}
              {step.label}
            </div>
          ))}
        </div>

        {/* PHYSICAL WOODEN DETECTIVE CORKBOARD WITH RED STRING CONNECTIONS */}
        <div className="relative corkboard-surface rounded-xl p-5 sm:p-7 overflow-hidden">
          {/* Decorative SVG Red Detective String Crisscrossing the Corkboard */}
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full opacity-75"
            viewBox="0 0 1000 500"
            preserveAspectRatio="none"
          >
            <line x1="220" y1="140" x2="540" y2="260" stroke="#b92220" strokeWidth="2.5" />
            <line x1="540" y1="260" x2="790" y2="150" stroke="#b92220" strokeWidth="2.5" />
            <line x1="250" y1="360" x2="540" y2="260" stroke="#b92220" strokeWidth="2.5" />
            <line x1="540" y1="260" x2="770" y2="370" stroke="#b92220" strokeWidth="2.5" />
          </svg>

          {/* Top Pinned Case Title Banner */}
          <div className="relative z-10 max-w-xl mx-auto rounded bg-[#f5e7c9] border-2 border-[#7a5430] px-5 py-3 text-center shadow-lg mb-6 -rotate-[0.6deg]">
            <div className="font-serif text-2xl font-bold text-[#22160d] uppercase tracking-wider">
              INVESTIGATION: {activeCase.title}
            </div>
            <div className="font-mono text-[11px] text-dool-burgundy">
              {activeCase.code} • {activeCase.connectedRealities.join(" • ")}
            </div>
          </div>

          {linkSource && (
            <div className="relative z-10 mb-4 text-center">
              <span className="px-4 py-1.5 rounded-full bg-dool-burgundy text-white font-mono text-xs shadow-lg">
                RED THREAD PINNED TO {linkSource} — CLICK A SECOND EVIDENCE CARD TO CONNECT
              </span>
            </div>
          )}

          {/* Pinned Evidence Documents on Corkboard */}
          <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-5">
            {activeCase.evidence.map((ev, i) => {
              const isExamined = discovered.includes(ev.code);
              const isPinSource = linkSource === ev.code;
              return (
                <div
                  key={ev.id}
                  style={{ transform: `rotate(${i % 2 === 0 ? "-0.8deg" : "0.8deg"})` }}
                  className={`relative archival-paper rounded-sm p-4 border-2 shadow-xl transition-all ${
                    isPinSource
                      ? "border-dool-burgundy ring-4 ring-[#ffd685]"
                      : "border-[#8e6638]"
                  }`}
                >
                  {/* Red Corkboard Push-Pin */}
                  <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 h-5 w-5 rounded-full bg-gradient-to-br from-[#e03b38] to-[#7c1211] border-2 border-[#fff3d2] shadow-md" />

                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="font-bold text-dool-burgundy">
                      {ev.code} • {ev.evidenceType} ({ev.realityCode})
                    </span>
                    {isExamined && (
                      <span className="inline-flex items-center gap-1 text-emerald-800 font-bold">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        VERIFIED
                      </span>
                    )}
                  </div>

                  <h3 className="mt-1 font-serif text-lg font-bold text-[#22160d]">
                    {ev.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#4f3621]">{ev.summary}</p>

                  {isExamined && (
                    <div className="mt-2.5 p-2 rounded-sm bg-[#fae69a]/80 border border-[#b59437] font-typewriter text-[11px] text-[#3a260a] shadow-sm">
                      NOTE: {ev.hiddenClue}
                    </div>
                  )}

                  <div className="mt-3 pt-2.5 border-t border-[#7a5430]/25 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => inspectEvidence(ev)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#4a2b17] hover:bg-[#52249c] text-[#fff4de] font-mono text-[10px] uppercase shadow transition-colors"
                    >
                      <Flashlight className="h-3.5 w-3.5" />
                      UV Forensic Lab
                    </button>
                    <button
                      type="button"
                      onClick={() => connectEvidencePin(ev.code)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#7a5430]/50 font-mono text-[10px] uppercase text-[#4a2b17] hover:bg-dool-burgundy/15"
                    >
                      <Link2 className="h-3 w-3" />
                      {isPinSource ? "Cancel" : "Pin Red String"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {boardLinks.length > 0 && (
            <div className="relative z-10 mt-5 flex flex-wrap items-center gap-2 bg-black/55 rounded-lg p-3">
              <span className="font-mono text-[10px] uppercase text-[#f6cf84]">
                PINNED STRING LINKS:
              </span>
              {boardLinks.map((l, i) => (
                <span
                  key={i}
                  className="px-2.5 py-0.5 rounded bg-dool-burgundy text-white font-mono text-[11px]"
                >
                  {l.from} ━━ {l.to}
                </span>
              ))}
            </div>
          )}

          {/* Bottom Corkboard Bar: Witnesses & Evidence Buttons (Exact Image 1 Row 3 Col 2!) */}
          <div className="relative z-10 mt-6 pt-4 border-t border-black/35 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {activeCase.witnesses.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => openWitness(w)}
                  className="gold-bevel-btn inline-flex items-center gap-2 px-4 py-2 rounded font-serif text-sm font-bold"
                >
                  <Users className="h-4 w-4" />
                  Interview {w.name} ({w.realityCode})
                </button>
              ))}
            </div>

            <span className="px-4 py-1.5 rounded bg-[#2b1a10]/90 border border-[#d6a65d]/60 font-mono text-xs text-[#fce4b4]">
              Evidence ({discovered.length}/{activeCase.evidence.length})
            </span>
          </div>
        </div>

        {/* PLAYABLE DETECTIVE DEDUCTION PUZZLE — CRACK THE CASE CONTRADICTION! */}
        {puzzle && (
          <div className="wood-panel rounded-2xl p-6 space-y-4 border-2 border-[#d4a259]/75">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Lightbulb className="h-5 w-5 text-[#ffd97d]" />
                <h2 className="font-serif text-2xl font-bold text-[#fce4b4]">
                  Detective Deduction — Crack the Contradiction
                </h2>
              </div>
              {deductionCracked && (
                <Stamp label="CONTRADICTION CRACKED" tone="emerald" size="sm" rotate={-3} />
              )}
            </div>

            <p className="font-serif text-base sm:text-lg text-[#fff4de]">
              {puzzle.question}
            </p>

            <div className="grid gap-2.5">
              {puzzle.options.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={deductionCracked}
                  onClick={() => handlePickDeduction(opt)}
                  className={`text-left p-3.5 rounded-xl border-2 transition-all font-serif text-sm sm:text-base ${
                    deductionCracked && opt.correct
                      ? "bg-emerald-950/75 border-emerald-400 text-emerald-100 font-bold"
                      : "bg-black/45 hover:bg-[#3a2214] border-[#b58443]/45 hover:border-[#ffe29e] text-[#f4e6cc]"
                  }`}
                >
                  <span className="font-mono text-xs uppercase text-[#f5cf87] mr-2">
                    [{opt.id.toUpperCase()}]
                  </span>
                  {opt.text}
                </button>
              ))}
            </div>

            {deductionFeedback && deductionFeedback.caseCode === activeCase.code && (
              <div
                className={`p-3.5 rounded-xl border text-xs sm:text-sm font-serif ${
                  deductionFeedback.ok
                    ? "bg-emerald-950/70 border-emerald-400 text-emerald-100"
                    : "bg-[#4f1d1b]/80 border-[#e27671] text-[#ffe8e6]"
                }`}
              >
                {deductionFeedback.text}
                {deductionFeedback.ok && (
                  <div className="mt-1 font-mono text-[11px] text-[#ffe59e]">
                    ★ UNLOCKED KILLER CROSS-EXAMINATION QUESTION FOR WITNESS INTERVIEWS!
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* FORMAL DEPARTMENTAL VERDICT + MULTIVERSE GAZETTE REVEAL */}
        <div className="wood-panel rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Gavel className="h-5 w-5 text-[#f4c675]" />
            <h2 className="font-serif text-2xl font-bold text-[#fce4b4]">
              Formal Departmental Ruling
            </h2>
          </div>

          {activeCase.decision ? (
            <div className="parchment-clipboard rounded-xl p-6 space-y-2 border-2 border-emerald-700/60">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#7a5430]/35 pb-2">
                <div className="font-mono text-xs font-bold text-dool-burgundy uppercase">
                  D.O.O.L. MULTIVERSE GAZETTE // TIMELINE OUTCOME ({activeCase.decision.worldImpactTag})
                </div>
                <Stamp label="VERDICT SEALED" tone="emerald" size="sm" rotate={-4} />
              </div>
              <div className="font-serif text-2xl font-bold text-[#22160d]">
                {activeCase.decision.choiceLabel}
              </div>
              <p className="font-serif text-base text-[#3b2715] leading-relaxed">
                {activeCase.decision.consequenceSummary}
              </p>
            </div>
          ) : (
            <div className="grid gap-3">
              {activeCase.decisionOptions.map((opt) => (
                <div
                  key={opt.key}
                  className="p-4 rounded-xl bg-black/45 border border-[#b58443]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="font-serif text-lg font-bold text-[#fff4de]">
                      {opt.label}
                    </div>
                    <p className="text-xs text-[#cbb089] mt-0.5">{opt.summary}</p>
                  </div>
                  <button
                    type="button"
                    disabled={Boolean(decidingKey)}
                    onClick={() => submitCaseRuling(opt)}
                    className="shrink-0 gold-bevel-btn px-5 py-2 rounded font-serif text-sm font-bold disabled:opacity-45"
                  >
                    {decidingKey === opt.key ? "Sealing..." : "Seal Verdict"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* INTERACTIVE UV BLACKLIGHT FORENSIC LAB MODAL */}
        <AnimatePresence>
          {inspectingEv && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[80] flex items-center justify-center bg-black/88 backdrop-blur-md p-4"
            >
              <motion.div
                initial={{ scale: 0.88, opacity: 0 }}
                animate={{ scale: 1, opacity: 1, rotate: evTilt }}
                exit={{ scale: 0.9, opacity: 0 }}
                onMouseMove={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  setUvSpot({
                    x: ((e.clientX - r.left) / r.width) * 100,
                    y: ((e.clientY - r.top) / r.height) * 100,
                  });
                }}
                className={`relative w-full max-w-2xl rounded-xl p-6 sm:p-8 overflow-hidden transition-colors duration-300 ${
                  uvMode
                    ? "bg-[#130b26] border-2 border-[#a87eff] text-[#ece0ff] shadow-[0_0_60px_rgba(143,82,255,0.55)] cursor-crosshair"
                    : "parchment-clipboard text-[#22160d]"
                }`}
              >
                {/* Live Cursor-Tracking UV Blacklight Spotlight Beam */}
                {uvMode && (
                  <div
                    className="pointer-events-none absolute inset-0 z-10"
                    style={{
                      background: `radial-gradient(circle 165px at ${uvSpot.x}% ${uvSpot.y}%, rgba(186,132,255,0.34), rgba(19,11,38,0.78) 85%)`,
                    }}
                  />
                )}

                <div className="relative z-20 flex flex-wrap items-start justify-between gap-3 border-b border-current/25 pb-3">
                  <div>
                    <div
                      className={`font-mono text-[10px] font-bold uppercase ${
                        uvMode ? "text-[#c4a1ff]" : "text-dool-burgundy"
                      }`}
                    >
                      FORENSIC LAB // {inspectingEv.code} ({inspectingEv.realityCode})
                    </div>
                    <h3 className="font-serif text-2xl font-bold">
                      {inspectingEv.title}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        doolAudio.playKeySnap();
                        setUvMode((v) => !v);
                      }}
                      className={`px-3 py-1.5 rounded-full font-mono text-[11px] font-bold inline-flex items-center gap-1.5 border ${
                        uvMode
                          ? "bg-[#6532c2] border-[#e2cfff] text-white"
                          : "bg-[#2a1a10] border-[#c89652] text-[#fce4b4]"
                      }`}
                    >
                      <Flashlight className="h-3.5 w-3.5" />
                      {uvMode ? "UV Lamp: ON" : "🔦 UV Blacklight"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEvTilt((t) => (t === 0 ? -2.5 : t === -2.5 ? 2.5 : 0))}
                      className="p-2 rounded bg-current/10"
                      title="Tilt exhibit"
                    >
                      <RotateCw className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setInspectingEv(null)}
                      className="p-2 rounded bg-current/10"
                      title="Close"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="relative z-20 mt-4 space-y-3 text-sm">
                  <div
                    className={`p-3 rounded font-mono text-xs space-y-1 ${
                      uvMode
                        ? "bg-[#241347]/80 border border-[#8e63eb]/40"
                        : "bg-[#e2cda6]/75"
                    }`}
                  >
                    <div>ISSUER: {inspectingEv.inspectableDetails.issuer}</div>
                    <div>STAMPED: {inspectingEv.inspectableDetails.dateStamped}</div>
                    <div>INK ANALYSIS: {inspectingEv.inspectableDetails.inkAnalysis}</div>
                  </div>

                  {inspectingEv.inspectableDetails.annotations && (
                    <ul className="list-disc pl-5 font-serif text-base space-y-1">
                      {inspectingEv.inspectableDetails.annotations.map((a, i) => (
                        <li key={i}>{a}</li>
                      ))}
                    </ul>
                  )}

                  {/* UV-ONLY HIDDEN FORENSIC BREAKTHROUGH! */}
                  {uvMode ? (
                    <div className="p-4 rounded-lg bg-[#2e1463]/90 border-2 border-dashed border-[#cfaeff] shadow-[0_0_24px_rgba(190,130,255,0.65)] space-y-2">
                      <div className="font-mono text-[10px] font-bold tracking-[0.2em] text-[#e0c2ff] uppercase">
                        ★ ULTRAVIOLET FORENSIC PROOF REVEALED
                      </div>
                      <p className="font-serif italic text-lg text-white">
                        {inspectingEv.hiddenClue}
                      </p>
                      {!uvLoggedCodes.includes(inspectingEv.code) ? (
                        <button
                          type="button"
                          onClick={() => {
                            doolAudio.playStampThud();
                            setUvLoggedCodes((p) => [...p, inspectingEv.code]);
                          }}
                          className="px-4 py-1.5 rounded bg-[#a26bff] hover:bg-[#b587ff] text-[#140826] font-mono text-xs font-bold uppercase"
                        >
                          Log UV Proof to Corkboard (+5% Truth) →
                        </button>
                      ) : (
                        <div className="font-mono text-xs text-emerald-300 font-bold">
                          ✓ UV PROOF LOGGED TO CASE BOARD
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="p-3 rounded bg-dool-burgundy/10 border border-dashed border-dool-burgundy/50 flex items-center justify-between gap-2 text-xs">
                      <span className="font-typewriter">
                        Faint ultraviolet ink residue detected beneath the typed record...
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          doolAudio.playKeySnap();
                          setUvMode(true);
                        }}
                        className="shrink-0 font-mono font-bold text-[#5e26a8] hover:underline"
                      >
                        Switch to UV Lamp →
                      </button>
                    </div>
                  )}

                  {inspectingEv.redactionText && (
                    <div className="text-xs font-mono">
                      REDACTION:{" "}
                      <RedactedText
                        text={inspectingEv.redactionText}
                        revealable
                        onPaper={!uvMode}
                      />
                    </div>
                  )}
                </div>

                <div className="relative z-20 mt-5 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setInspectingEv(null)}
                    className="gold-bevel-btn px-5 py-2 rounded font-serif text-sm font-bold"
                  >
                    Return to Corkboard
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  /* === PERSONAL SELF-CASES (004–006) + DEPARTMENT PRIORITY CASES (001–003) === */
  const personalCases = cases.filter((c) => c.isPersonal);
  const departmentCases = cases.filter((c) => !c.isPersonal);

  const renderCaseCard = (c: CaseItem) => (
    <motion.button
      key={c.id}
      type="button"
      whileHover={{ y: -2 }}
      onClick={() => openCaseFile(c)}
      className="text-left parchment-clipboard rounded-lg p-6 transition-all hover:brightness-[1.03] cursor-pointer"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-xs font-bold text-dool-burgundy">
            {c.code}
          </span>
          <Stamp label={c.priority} tone="crimson" size="sm" rotate={-2} />
        </div>
        <span className="font-mono text-xs text-[#593c24] font-bold">
          {c.evidence.length} CLUES · {c.witnesses.length}{" "}
          {c.isPersonal ? "ALTERNATE SUSPECTS" : "WITNESSES"}
        </span>
      </div>

      <h2 className="mt-2.5 font-serif text-2xl sm:text-3xl font-bold text-[#22160d]">
        {c.title}
      </h2>
      <p className="font-serif italic text-sm text-[#6b4728] mt-0.5">
        {c.subtitle}
      </p>
      <p className="mt-2.5 text-sm text-[#3d2918] leading-relaxed">{c.summary}</p>

      <div className="mt-5 flex items-center gap-3">
        <div className="flex-1 h-2 rounded-full bg-[#c4ab81] overflow-hidden border border-[#7a5430]/40">
          <div
            className="h-full bg-gradient-to-r from-[#792b29] to-[#b57435]"
            style={{ width: `${c.subjectCase?.progress ?? 10}%` }}
          />
        </div>
        <span className="font-mono text-xs font-bold text-dool-burgundy">
          {c.subjectCase?.progress ?? 10}% — OPEN FILE →
        </span>
      </div>
    </motion.button>
  );

  return (
    <div className="space-y-8 pb-20">
      <div className="rounded-lg bg-[#1c130d]/95 border border-[#b8925a]/35 px-6 py-5 shadow-lg">
        <div className="font-mono text-[11px] tracking-[0.2em] text-[#c7a169] uppercase">
          Case Desk
        </div>
        <h1 className="mt-1 font-serif text-3xl font-bold text-[#f7ebd4]">
          Investigations
        </h1>
        <p className="mt-1.5 text-sm text-[#c7b398] max-w-2xl leading-relaxed">
          Three personal files directly implicating you — plus three interconnected Department investigations. Inspect exhibits under UV light, interrogate your own alternate selves, and seal rulings that follow you back to dinner.
        </p>
      </div>

      {personalCases.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-baseline justify-between border-b border-[#b8925a]/25 pb-2">
            <h2 className="font-serif text-xl font-bold text-[#f5e7ce]">
              Personal Files About You
            </h2>
            <span className="font-mono text-[11px] text-[#b89c78] uppercase">
              Cases 004 – 006 · Suspects: Your Other Selves
            </span>
          </div>
          <div className="grid grid-cols-1 gap-5">
            {personalCases.map(renderCaseCard)}
          </div>
        </div>
      )}

      {departmentCases.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-baseline justify-between border-b border-[#b8925a]/25 pb-2">
            <h2 className="font-serif text-xl font-bold text-[#f5e7ce]">
              Department Priority Archives
            </h2>
            <span className="font-mono text-[11px] text-[#b89c78] uppercase">
              Cases 001 – 003
            </span>
          </div>
          <div className="grid grid-cols-1 gap-5">
            {departmentCases.map(renderCaseCard)}
          </div>
        </div>
      )}
    </div>
  );
}
