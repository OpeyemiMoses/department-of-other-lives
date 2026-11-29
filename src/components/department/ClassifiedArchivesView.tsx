"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Eye,
  FileSearch,
  Flashlight,
  FolderOpen,
  Lock,
  Radio,
  Sparkles,
  Unlock,
} from "lucide-react";
import { RedactedText } from "@/components/ui/RedactedText";
import { Stamp } from "@/components/ui/Stamp";
import { InteractiveVaultDoor } from "@/components/art/InteractiveVaultDoor";
import { PortalArchwayArt } from "@/components/art/RealityVistaArt";
import { doolAudio } from "@/lib/audio";

interface VaultExhibit {
  id: string;
  code: string;
  title: string;
  dateStamped: string;
  classification: string;
  body: string[];
  uvHiddenNote: string;
  redactedLine: string;
  actionLabel?: string;
  actionReality?: string;
}

interface VaultDrawerDef {
  id: string;
  label: string;
  subtitle: string;
  recordIndex: number;
  exhibits: VaultExhibit[];
}

function buildVaultDrawers(subjectName: string, subjectCode: string): VaultDrawerDef[] {
  return [
    {
      id: "unexplained-records",
      label: "Unexplained Records",
      subtitle: `FORM 000-Z (${subjectCode}) & 144 Hz Empty Earth Tape`,
      recordIndex: 1,
      exhibits: [
        {
          id: "form-000z",
          code: "EXHIBIT UNEX-01 // FORM 000-Z",
          title: `Pre-Dated Subject Jacket — ${subjectName}`,
          dateStamped: "FILED: 14 NOVEMBER 1989 (ANNEX R19)",
          classification: "TOP SECRET — EYES ONLY",
          body: [
            `SUBJECT REGISTERED: ${subjectName.toUpperCase()} (${subjectCode})`,
            `ORIGIN ANCHOR: R01 — THE ORIGINAL // STATUS: PRE-ASSIGNED BEFORE INTAKE`,
            `ARCHIVAL ANOMALY: Ink spectrometry confirms this jacket was stamped in burgundy Director-grade iron gall ink 37 years before ${subjectName} ever dragged the brass key across the Evidence Book.`,
            `MARGIN ENTRY (CLERK INITIALS E.K.): "Do not prune R01. When the brass key reaches ${subjectName}, assign Watson immediately. They are the only anchor whose five branches still hold resonance across R08, R12, and R19."`,
          ],
          uvHiddenNote: `UV HANDWRITING (ELENA KESTREL, R18): "${subjectName} — if you are reading this under blacklight, the First Director lied about why R18 fell. The brass key didn't open your file. Your file opened the door to R20. Ask Watson about the feather he burned in 1989."`,
          redactedLine: "COUNTER-SIGNED BY E. KESTREL — SURVIVING R18 ARCHIVIST",
        },
        {
          id: "tape-144hz",
          code: "EXHIBIT UNEX-02 // AUDIO REEL #144",
          title: "Intercepted 144 Hz Broadcast — Reality R08",
          dateStamped: "RECORDED: CYCLE 417 // EMPTY EARTH STATION",
          classification: "ACOUSTIC ANOMALY",
          body: [
            `[00:00:04] — Static clears on 144.0 Hz. Sound of rain hitting an empty concourse in R08 (The Empty Earth).`,
            `[00:00:19] — Unidentified voice (98.4% vocal print match to ${subjectName}'s R12 alternate self): "If anyone at the desk in R01 is still listening — the trains on Platform 12 aren't vanishing. They're being rerouted into Vault 7."`,
            `[00:00:38] — Heavy metallic chime identical to the Annex R19 Brass Vault lock. Signal cuts out.`,
          ],
          uvHiddenNote: `UV SPECTROGRAM WATERMARK: Coordinates encoded inside the 144 Hz carrier wave: R08 • R12 • R19 — the exact three-reality cipher for Annex Vault Zero.`,
          redactedLine: "VOICEPRINT MATCH CONFIRMED: SUBJECT ALTERNATE BRANCH R12",
          actionLabel: "Jump to R08 Portal",
          actionReality: "R08",
        },
      ],
    },
    {
      id: "sealed-cases",
      label: "Sealed Case Files",
      subtitle: "Arthur Vance Double Autopsy & Platform 12 Manifest",
      recordIndex: 1,
      exhibits: [
        {
          id: "vance-comparison",
          code: "EXHIBIT CASE-001-X // DUAL CERT COMPARISON",
          title: "The Man Who Didn't Die — Forensic Comparison",
          dateStamped: "NORTHGATE PARISH (R01) vs. NORTHGATE ANNEX (R02)",
          classification: "CONTRADICTION VERIFIED",
          body: [
            `RECORD A (R01): Arthur Vance pronounced deceased May 14 at Northgate Infirmary. Signed by Attending Clerk J. Sterling.`,
            `RECORD B (R02): Arthur Vance pronounced deceased November 02 — six months later — wearing the exact same pocket watch stopped at 11:44 PM.`,
            `FORENSIC FINDING: Both certificates bear the identical hairline scratch on the letter "V" from the same fountain pen — proving one clerk crossed realities to stage two deaths.`,
          ],
          uvHiddenNote: `UV MARGIN STAMP: "Vance didn't die in either world. He traded his R01 biography at R14 Vault 7 so he could vanish into R09 — The Perfect Life."`,
          redactedLine: "TRUE LOCATION OF ARTHUR VANCE: RESIDENT ALIAS IN REALITY R09",
          actionLabel: "Investigate R09 Portal",
          actionReality: "R09",
        },
        {
          id: "platform-12-manifest",
          code: "EXHIBIT CASE-002-X // TRANSIT LEDGER",
          title: "Platform 12 Midnight Train Passenger Manifest",
          dateStamped: "R12 CONCOURSE // DEPARTURE 00:00",
          classification: "CONFISCATED",
          body: [
            `PASSENGER #07: [INK SMEARED — PARTIAL MATCH TO ${subjectName.toUpperCase()}] — Ticket punched in R12, luggage tag stamped R14 Vault 7.`,
            `CONDUCTOR NOTE: "Passenger handed me an unmarked envelope sealed with red owl wax and asked if Watson was still sitting on the Classified ledger."`,
            `STATUS: Train arrived at terminus empty; only a single graphite rubbing of a brass keyhole remained on Seat 7B.`,
          ],
          uvHiddenNote: `UV TICKET STUB BACK: "Tell my R01 self not to trust any contract from R14. They lease memories and never return the original."`,
          redactedLine: "DESTINATION CODE STAMPED UNDER ULTRAVIOLET: VAULT 7, REALITY R14",
          actionLabel: "Jump to R12 Portal",
          actionReality: "R12",
        },
      ],
    },
    {
      id: "restricted-realities",
      label: "Restricted Realities",
      subtitle: "Coordinates R17, R18, R19 & R20 Field Reports",
      recordIndex: 0,
      exhibits: [
        {
          id: "r18-pruning",
          code: "EXHIBIT REAL-18 // INCIDENT REPORT 1989",
          title: "The Pruning of R18 — The Dead Timeline",
          dateStamped: "OCTOBER 31, 1989 // SEALED BY FIRST DIRECTOR",
          classification: "RESTRICTED REALITY LOG",
          body: [
            `SUMMARY: On October 31, 1989, Reality R18 was ordered severed from the Brass Portal Wheel after its inhabitants discovered how to view their own D.O.O.L. dossiers.`,
            `CASUALTY NOTE: Senior Archivist Elena Kestrel refused evacuation and locked herself inside the Obsidian Conservatory with the master copy of Form 000-Z.`,
            `CURRENT TELEMETRY: Despite 37 years of quarantine, frost-covered messages from R18 still slip through the cracks whenever a new subject unlocks the Evidence Book.`,
          ],
          uvHiddenNote: `UV COORDINATE KEY: "R18 is not dead — it is frozen at the exact second the brass key left Elena's hand. Look inside R18's border if you dare."`,
          redactedLine: "SURVIVING SIGNAL ORIGIN: OBSIDIAN VAULT, REALITY R18",
        },
        {
          id: "r19-observation",
          code: "EXHIBIT REAL-19 // ANNEX TELEMETRY",
          title: "Annex R19 — The Observation Deck",
          dateStamped: "CONTINUOUS LOG // CYCLE 418",
          classification: "INTERNAL WATCHLIST",
          body: [
            `PURPOSE: Every department desk, every brass key, and every subject dossier is observed from behind one-way stained glass in Annex R19.`,
            `ANOMALY: Three cycles ago, the observers in R19 stopped filing reports — yet the mechanical timeline engines keep spinning on their own.`,
            `DIRECTIVE: Only a subject carrying 5 Brass Key Shards or the R08-R12-R19 cipher can open Vault Zero to learn who is still pulling the levers.`,
          ],
          uvHiddenNote: `UV OPERATOR LOG: "There are no directors left in R19. Only the Evidence Book itself — and Watson trying to keep the subjects safe from R20."`,
          redactedLine: "ANNEX R19 CHAIR STATUS: VACANT SINCE CYCLE 415",
        },
      ],
    },
    {
      id: "department-history",
      label: "Department History",
      subtitle: "1894 Founding Charter & Watson's Classified Origin",
      recordIndex: 0,
      exhibits: [
        {
          id: "charter-1894",
          code: "EXHIBIT HIST-01 // CHARTER LEDGER",
          title: "Founding of The Department of Other Lives (1894)",
          dateStamped: "NOVEMBER 1894 // FIRST MERIDIAN CONVERGENCE",
          classification: "ARCHIVAL ORIGIN",
          body: [
            `ARTICLE I: Every major human choice splits the meridian. Most lives remain silent echoes, never intersecting. The Department was founded to catalog those echoes before Reality Bleed tears R01 apart.`,
            `ARTICLE IV: No human archivist may hold the Brass Key for more than seven cycles without suffering biographical drift (forgetting which life was originally theirs).`,
            `ARTICLE IX (WATSON PROTOCOL): Companion Owl Unit "Watson" was appointed permanent Desk Guardian because avian memory resists meridian drift — he remembers every version of every subject he has ever guided.`,
          ],
          uvHiddenNote: `UV POSTSCRIPT IN WATSON'S OWN HANDWRITING: "I never told ${subjectName} this, because it would frighten them: I promised Elena Kestrel in 1989 that I would watch over their R01 self until they were strong enough to open R20."`,
          redactedLine: "WATSON SERVICE TENURE: 132 CYCLES // ZERO MEMORY DRIFT",
        },
      ],
    },
    {
      id: "overarching-mystery",
      label: "The Overarching Mystery (R20)",
      subtitle: "Coordinate R20 — The Unopened Door (Final Revelation)",
      recordIndex: 2,
      exhibits: [
        {
          id: "r20-truth",
          code: "EXHIBIT OMEGA // COORDINATE R20",
          title: "R20 — The Unopened Door (Why the Book Chose You)",
          dateStamped: "TIMESTAMP: [BEFORE ORIGIN]",
          classification: "OMEGA CLEARANCE",
          body: [
            `THE TRUTH OF THE EVIDENCE BOOK: You did not stumble onto D.O.O.L. by accident, ${subjectName}. Coordinate R20 is the Single Unsplit Timeline — the place where every road you didn't take is still waiting behind one locked brass door.`,
            `THE REAL REASON YOUR FILE PREDATED YOU: Elena Kestrel discovered that Reality Bleed across R08, R12, and R14 is caused by R20 slowly leaking back into R01. Only an anchor who has faced their own alternate lives can turn the final lock and decide what happens to the multiverse.`,
            `YOUR FINAL AUTHORITY IS NOW ACTIVE: Enter the R20 Chamber below to choose the fate of The Department of Other Lives.`,
          ],
          uvHiddenNote: `UV FINAL INSCRIPTION: "Whatever door you choose in R20, ${subjectName}, Watson will fly with you to the other side."`,
          redactedLine: "R20 LOCK OVERRIDE: READY FOR SUBJECT FINAL RULING",
        },
      ],
    },
  ];
}

const R20_ENDINGS = [
  {
    key: "shatter_annex",
    title: "Shatter Annex R19 & Free All 20 Realities",
    tagline: "End Department surveillance forever — every alternate self gets to choose their own fate.",
    epilogue:
      "You slam the brass key backward in the R20 lock. Across twenty worlds, the one-way stained glass of Annex R19 dissolves into warm golden dust. Your five alternate selves feel the surveillance lift for the first time in their lives — and on Platform 12, the missing train finally pulls into daylight.",
  },
  {
    key: "new_archivist",
    title: "Take the Archivist's Chair Beside Watson",
    tagline: "Rebuild D.O.O.L. honestly — seal Reality Bleed without erasing anyone's life.",
    epilogue:
      "You steady the spinning brass wheel and sign Form 000-Z with your own ink, rewriting the Charter from scratch. Reality Bleed across R08 and R14 stabilizes into calm starlight. Watson perches proudly on your desk, adjusting his spectacles: 'Partners, then. Honestly, I've waited a hundred cycles for an archivist like you.'",
  },
  {
    key: "bridge_unchosen",
    title: "Open a Permanent Bridge to Your Unchosen Self",
    tagline: "Keep R01 alive while forging a living doorway between the life you chose and the life you left behind.",
    epilogue:
      "Instead of sealing R20, you prop the brass door open by half an inch. For the first time in Department history, R01 and R02 share a quiet, safe doorway — no stolen memories, no redactions, just two versions of you finally free to meet for coffee and compare notes.",
  },
];

export function ClassifiedArchivesView({
  subjectName = "Subject",
  subjectCode = "DOOL-001",
  shardCount = 0,
  vaultOpen = false,
  onUnlockVault,
  onJumpToReality,
  onAskWatsonAboutArchive,
}: {
  subjectName?: string;
  subjectCode?: string;
  shardCount?: number;
  vaultOpen?: boolean;
  onUnlockVault?: () => void;
  onJumpToReality?: (code: string) => void;
  onAskWatsonAboutArchive: (prompt: string) => void;
}) {
  const [resolvedCaseCodes, setResolvedCaseCodes] = useState<string[]>([]);
  const [viewingDrawerId, setViewingDrawerId] = useState<string | null>(null);
  const [uvLightOn, setUvLightOn] = useState(false);
  const [declassifiedIds, setDeclassifiedIds] = useState<string[]>([]);
  const [showR20Finale, setShowR20Finale] = useState(false);
  const [chosenEndingKey, setChosenEndingKey] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/investigations")
      .then((r) => r.json())
      .then((d) => {
        if (d.cases) {
          const done = d.cases
            .filter((c: { decision: unknown }) => Boolean(c.decision))
            .map((c: { code: string }) => c.code);
          setResolvedCaseCodes(done);
        }
      })
      .catch(() => {});

    try {
      const savedEnd = localStorage.getItem("dool_r20_ending");
      if (savedEnd) setChosenEndingKey(savedEnd);
    } catch {
      // ignore
    }
  }, []);

  const drawers = buildVaultDrawers(subjectName, subjectCode);
  const activeDrawer = drawers.find((d) => d.id === viewingDrawerId) ?? null;

  const isDrawerUnlocked = (drawer: VaultDrawerDef) =>
    vaultOpen ||
    drawer.recordIndex === 0 ||
    resolvedCaseCodes.length >= drawer.recordIndex;

  const chooseEnding = (ending: (typeof R20_ENDINGS)[number]) => {
    doolAudio.playKeyUnlock();
    setChosenEndingKey(ending.key);
    try {
      localStorage.setItem("dool_r20_ending", ending.key);
    } catch {
      // ignore
    }
    onAskWatsonAboutArchive(
      `Watson, I stepped into R20 — The Unopened Door — and chose: "${ending.title}". Tell me what happens to us now.`
    );
  };

  /* === R20 FINAL REVELATION CHAMBER (PLAYABLE ENDING!) === */
  if (showR20Finale) {
    const selectedEnding = R20_ENDINGS.find((e) => e.key === chosenEndingKey);
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="space-y-5 pb-24"
      >
        <button
          type="button"
          onClick={() => setShowR20Finale(false)}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#2b1a10]/90 border border-[#d6a65d]/70 font-serif text-sm text-[#fce4b4]"
        >
          <ArrowLeft className="h-4 w-4" />
          Return to Brass Vault Archives
        </button>

        <div className="wood-panel rounded-2xl overflow-hidden">
          <div className="relative h-64 sm:h-72 w-full">
            <PortalArchwayArt code="R20" className="w-full h-full" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#160d08] via-black/35 to-transparent flex flex-col justify-end p-6">
              <span className="font-mono text-xs tracking-[0.26em] text-[#ffe191] uppercase">
                COORDINATE R20 // THE UNOPENED DOOR
              </span>
              <h1 className="font-serif text-3xl sm:text-4xl font-bold text-white mt-1">
                The Final Choice of {subjectName}
              </h1>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            {selectedEnding ? (
              <div className="parchment-clipboard rounded-xl p-6 sm:p-8 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#7a5430]/35 pb-3">
                  <div>
                    <div className="font-mono text-xs font-bold text-dool-burgundy uppercase">
                      OFFICIAL MULTIVERSE EPILOGUE // SEALED BY {subjectCode}
                    </div>
                    <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#22160d] mt-1">
                      {selectedEnding.title}
                    </h2>
                  </div>
                  <Stamp label="TIMELINE SEALED" tone="emerald" size="md" rotate={-5} />
                </div>
                <p className="font-serif text-lg leading-relaxed text-[#22160d]">
                  {selectedEnding.epilogue}
                </p>
                <div className="pt-2 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setChosenEndingKey(null)}
                    className="px-4 py-2 rounded border border-[#7a5430] font-mono text-xs text-[#4a301a] hover:bg-[#e5d2ae]"
                  >
                    Explore Another Ending →
                  </button>
                </div>
              </div>
            ) : (
              <>
                <p className="font-serif text-lg text-[#f3e3c6] leading-relaxed">
                  Behind the Brass Vault Door sits the origin point of the Evidence Book itself.
                  Every thread — Arthur Vance&apos;s forged death certificates, Platform 12&apos;s vanished
                  train, Elena Kestrel&apos;s 1989 Form 000-Z — leads right here. How do you seal the multiverse?
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {R20_ENDINGS.map((end) => (
                    <button
                      key={end.key}
                      type="button"
                      onClick={() => chooseEnding(end)}
                      className="text-left parchment-clipboard rounded-xl p-5 flex flex-col justify-between hover:-translate-y-1 transition-all"
                    >
                      <div>
                        <div className="font-mono text-[10px] font-bold text-dool-burgundy uppercase">
                          FINAL RULING OPTION
                        </div>
                        <h3 className="font-serif text-xl font-bold text-[#22160d] mt-1">
                          {end.title}
                        </h3>
                        <p className="text-xs text-[#4f3620] mt-2 leading-relaxed">
                          {end.tagline}
                        </p>
                      </div>
                      <span className="mt-4 inline-block font-mono text-xs font-bold text-dool-burgundy">
                        SEAL THIS TIMELINE →
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </motion.div>
    );
  }

  /* === FULL-PAGE INTERACTIVE CLASSIFIED ARCHIVE FOLDER VIEWER! === */
  if (activeDrawer) {
    const unlocked = isDrawerUnlocked(activeDrawer);

    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-5 pb-24"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setViewingDrawerId(null);
              setUvLightOn(false);
            }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#2b1a10]/90 border border-[#d6a65d]/70 font-serif text-sm text-[#fce4b4] hover:border-[#ffe29e]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Brass Vault &amp; All 5 Drawers
          </button>

          {/* Interactive UV Blacklight Toggle! */}
          <button
            type="button"
            onClick={() => {
              doolAudio.playKeySnap();
              setUvLightOn((v) => !v);
            }}
            className={`px-4 py-2 rounded-full font-mono text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 border-2 transition-all ${
              uvLightOn
                ? "bg-[#4f2499] border-[#c4a1ff] text-white shadow-[0_0_24px_rgba(162,107,255,0.85)]"
                : "bg-[#26160d] border-[#d4a259] text-[#fce4b4] hover:border-[#ffe5a3]"
            }`}
          >
            <Flashlight className="h-4 w-4" />
            {uvLightOn ? "🔦 UV Blacklight: ON (Revealing Invisible Ink!)" : "🔦 Turn On UV Blacklight"}
          </button>
        </div>

        {/* Folder Header */}
        <div className="wood-panel rounded-xl px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-mono text-[10px] tracking-[0.22em] text-[#f5cf87] uppercase">
              ANNEX R19 VAULT DRAWER // {unlocked ? "DECLASSIFIED & OPEN" : "CLEARANCE LOCKED"}
            </div>
            <h1 className="font-serif text-3xl font-bold text-[#fff4de]">
              {activeDrawer.label}
            </h1>
            <p className="text-xs text-[#dec59c] mt-0.5">{activeDrawer.subtitle}</p>
          </div>

          <button
            type="button"
            onClick={() =>
              onAskWatsonAboutArchive(
                `Watson, I just opened "${activeDrawer.label}" inside the Vault — explain what Elena Kestrel left for me in these exhibits!`
              )
            }
            className="gold-bevel-btn px-4 py-2 rounded font-serif text-sm font-bold"
          >
            Confront Watson About This File →
          </button>
        </div>

        {/* Full-Page Physical Exhibits Inside This Drawer */}
        <div className="space-y-6">
          {activeDrawer.exhibits.map((ex) => {
            const revealed = declassifiedIds.includes(ex.id) || unlocked;
            return (
              <div
                key={ex.id}
                className={`relative rounded-xl p-6 sm:p-8 transition-all duration-300 ${
                  uvLightOn
                    ? "bg-[#150c2b] border-2 border-[#a77dff] text-[#e8dbff] shadow-[0_0_45px_rgba(130,72,245,0.45)]"
                    : "parchment-clipboard text-[#22160d]"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-current/20 pb-4">
                  <div>
                    <div
                      className={`font-mono text-xs font-bold tracking-wider uppercase ${
                        uvLightOn ? "text-[#b695ff]" : "text-dool-burgundy"
                      }`}
                    >
                      {ex.code}
                    </div>
                    <h2 className="font-serif text-2xl sm:text-3xl font-bold mt-1">
                      {ex.title}
                    </h2>
                    <div className="font-mono text-[11px] opacity-75 mt-1">
                      {ex.dateStamped}
                    </div>
                  </div>
                  <Stamp
                    label={ex.classification}
                    tone={uvLightOn ? "gold" : "crimson"}
                    size="sm"
                    rotate={-4}
                  />
                </div>

                {/* Typed Document Lines */}
                <div className="mt-5 space-y-3 font-serif text-[16px] sm:text-[17px] leading-relaxed">
                  {ex.body.map((para, i) => (
                    <p key={i}>{para}</p>
                  ))}
                </div>

                {/* HIDDEN UV ULTRAVIOLET HANDWRITING REVEALED WHEN UV LAMP IS ON! */}
                <AnimatePresence>
                  {uvLightOn ? (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="mt-5 p-4 rounded-lg bg-[#2a1557]/85 border-2 border-dashed border-[#c79eff] shadow-[0_0_24px_rgba(176,120,255,0.5)]"
                    >
                      <div className="flex items-center gap-2 font-mono text-[10px] font-bold tracking-[0.2em] text-[#d6b8ff] uppercase mb-1.5">
                        <Sparkles className="h-3.5 w-3.5" />
                        HIDDEN ULTRAVIOLET INK DETECTED
                      </div>
                      <p className="font-serif italic text-lg text-[#f0e4ff] leading-snug">
                        {ex.uvHiddenNote}
                      </p>
                    </motion.div>
                  ) : (
                    <div className="mt-5 p-3 rounded-lg bg-black/[0.06] border border-dashed border-[#7a5430]/40 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-mono text-[#5c3d22]">
                        Faint chemical residue detected between the typed lines...
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          doolAudio.playKeySnap();
                          setUvLightOn(true);
                        }}
                        className="font-mono text-[11px] font-bold text-[#5d26a8] hover:underline inline-flex items-center gap-1"
                      >
                        <Flashlight className="h-3.5 w-3.5" /> Shine UV Blacklight →
                      </button>
                    </div>
                  )}
                </AnimatePresence>

                {/* Sealed Redaction Line + Jump Actions */}
                <div className="mt-5 pt-4 border-t border-current/15 flex flex-wrap items-center justify-between gap-3">
                  <div className="font-mono text-xs">
                    <span className="opacity-70 mr-2">DECLASSIFIED RECORD:</span>
                    <RedactedText
                      text={ex.redactedLine}
                      revealable={revealed}
                      hint="Unlock the Brass Vault Door to decrypt"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {!revealed && (
                      <button
                        type="button"
                        onClick={() => setDeclassifiedIds((p) => [...p, ex.id])}
                        className="px-3 py-1.5 rounded bg-dool-burgundy text-white font-mono text-xs"
                      >
                        <Eye className="h-3.5 w-3.5 inline mr-1" /> Force Inspect
                      </button>
                    )}
                    {ex.actionReality && onJumpToReality && (
                      <button
                        type="button"
                        onClick={() => onJumpToReality(ex.actionReality!)}
                        className="gold-bevel-btn px-4 py-1.5 rounded font-serif text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <Radio className="h-3.5 w-3.5" />
                        {ex.actionLabel || `Jump to ${ex.actionReality}`} →
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {/* If this is Drawer 5 (R20) and Vault is open, show the big R20 Finale CTA! */}
          {activeDrawer.id === "overarching-mystery" && unlocked && (
            <div className="wood-panel rounded-2xl p-6 text-center space-y-3 border-2 border-[#ffe191]">
              <div className="font-mono text-xs tracking-[0.24em] text-[#ffe191] uppercase">
                OMEGA PORTAL READY
              </div>
              <h3 className="font-serif text-2xl font-bold text-white">
                Step Through Coordinate R20 — The Unopened Door
              </h3>
              <button
                type="button"
                onClick={() => {
                  doolAudio.playPortalTransit();
                  setShowR20Finale(true);
                }}
                className="gold-bevel-btn px-7 py-3 rounded-lg font-serif text-base font-bold uppercase tracking-wider"
              >
                Enter R20 Final Chamber →
              </button>
            </div>
          )}
        </div>
      </motion.div>
    );
  }

  /* === MAIN CLASSIFIED ARCHIVES: INTERACTIVE BRASS VAULT DOOR + 5 CLICK-TO-OPEN DRAWERS === */
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-6 items-start mb-20">
      <InteractiveVaultDoor
        unlockedShards={shardCount}
        requiredShards={5}
        vaultOpen={vaultOpen}
        onUnlockVault={() => onUnlockVault?.()}
      />

      <div className="wood-panel rounded-2xl p-6 sm:p-8 flex flex-col justify-between bg-gradient-to-b from-[#23160f]/95 to-[#140d09]/95">
        <div>
          <div className="border-b border-[#b58443]/40 pb-3 mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="font-serif text-3xl font-bold tracking-[0.14em] text-[#fce4b4] uppercase">
                CLASSIFIED ARCHIVES
              </h1>
              <p className="font-mono text-[10px] tracking-[0.22em] text-[#d6ae6c] uppercase mt-0.5">
                CLICK ANY UNLOCKED DRAWER TO INSPECT FULL CLASSIFIED EXHIBITS &amp; UV BLACKLIGHT CLUES
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-black/50 border border-[#d6a65d]/55 font-mono text-xs text-[#ffe3a3]">
              {vaultOpen ? "🔓 ALL 5 DRAWERS OPEN" : `Cases Sealed: ${resolvedCaseCodes.length}/3`}
            </span>
          </div>

          <div className="space-y-3">
            {drawers.map((drawer) => {
              const unlocked = isDrawerUnlocked(drawer);
              return (
                <button
                  key={drawer.id}
                  type="button"
                  onClick={() => {
                    if (!unlocked) {
                      doolAudio.playPageTurn();
                      return;
                    }
                    doolAudio.playBookOpen();
                    setViewingDrawerId(drawer.id);
                    setUvLightOn(false);
                  }}
                  className={`w-full rounded-xl border-2 px-5 py-4 flex items-center justify-between gap-4 text-left transition-all ${
                    unlocked
                      ? "border-[#c89652]/80 bg-gradient-to-r from-[#3a2416] via-[#2b1a10] to-[#1e120b] hover:border-[#ffe5a3] hover:-translate-y-0.5 shadow-lg cursor-pointer"
                      : "border-[#593c23]/60 bg-[#1a110b]/80 opacity-65 cursor-not-allowed"
                  }`}
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span
                      className={`mt-0.5 h-10 w-10 rounded-lg border flex items-center justify-center shrink-0 ${
                        unlocked
                          ? "bg-emerald-900/55 border-emerald-400/75 text-emerald-300"
                          : "bg-black/50 border-[#8f6327]/60 text-[#c99b56]"
                      }`}
                    >
                      {unlocked ? (
                        <FolderOpen className="h-5 w-5" />
                      ) : (
                        <Lock className="h-5 w-5" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="font-serif text-xl font-bold text-[#fce4b4] flex items-center gap-2">
                        {drawer.label}
                        <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-black/45 border border-[#b58443]/40 text-[#e8c688]">
                          {drawer.exhibits.length} {drawer.exhibits.length === 1 ? "EXHIBIT" : "EXHIBITS"}
                        </span>
                      </div>
                      <div className="text-xs text-[#d6be96] mt-0.5 truncate">
                        {unlocked
                          ? drawer.subtitle
                          : "Locked — Open the Brass Vault Door on the left (or seal cases) to unlock."}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 inline-flex items-center gap-1.5 font-mono text-xs font-bold ${
                      unlocked ? "text-[#ffe39c]" : "text-[#8e6e48]"
                    }`}
                  >
                    {unlocked ? (
                      <>
                        <FileSearch className="h-4 w-4" />
                        OPEN FILE →
                      </>
                    ) : (
                      <>
                        <Unlock className="h-3.5 w-3.5 opacity-40" />
                        LOCKED
                      </>
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          {vaultOpen && (
            <div className="mt-5 p-4 rounded-xl bg-gradient-to-r from-[#361b54]/80 via-[#2a1540]/85 to-[#361b54]/80 border-2 border-[#d4a8ff]/70 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-mono text-[10px] tracking-[0.22em] text-[#e0c2ff] uppercase">
                  VAULT ZERO BREACHED
                </div>
                <div className="font-serif text-lg font-bold text-white">
                  Coordinate R20 — The Unopened Door Awaits
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  doolAudio.playPortalTransit();
                  setShowR20Finale(true);
                }}
                className="gold-bevel-btn px-5 py-2.5 rounded-lg font-serif text-sm font-bold"
              >
                Step Into R20 Finale →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
