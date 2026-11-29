"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Feather,
  KeyRound,
  Lock,
  Mail,
  SkipForward,
} from "lucide-react";
import { Stamp } from "@/components/ui/Stamp";
import { doolAudio } from "@/lib/audio";

export interface RegisteredSubjectData {
  id: string;
  subjectCode: string;
  displayName: string;
  nickname?: string | null;
  originLocation?: string | null;
  occupation?: string | null;
  keyDecision: string;
  regret?: string | null;
  ambition?: string | null;
  signature: string;
  biography: string;
  originalExistenceSummary: string;
  departmentNote: string;
  portraitSeed: string;
  originRealityCode: string;
  status: string;
  observationStatus: string;
  alternateLives?: Array<{
    id: string;
    realityCode: string;
    name: string;
    title: string;
    status: string;
  }>;
}

interface BookRegistrationFormProps {
  onRegistered: (subject: RegisteredSubjectData) => void;
  onReturningLoginSuccess: () => void;
  onBackToDesk: () => void;
}

const PROCESSING_MESSAGES = [
  "Original identity confirmed",
  "Analyzing life decisions...",
  "Scanning alternate existences...",
  "Five alternate existences detected",
  "Subject record established",
];

export function BookRegistrationForm({
  onRegistered,
  onReturningLoginSuccess,
  onBackToDesk,
}: BookRegistrationFormProps) {
  const [page, setPage] = useState<0 | 1 | 2 | 3 | 4>(0);
  const [direction, setDirection] = useState<1 | -1>(1);

  const [email, setEmail] = useState("");
  const [checkingEmail, setCheckingEmail] = useState(false);
  const [existingMatch, setExistingMatch] = useState<{
    subjectCode: string;
    originRealityCode: string;
    status: string;
  } | null>(null);
  const [returningPassword, setReturningPassword] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [displayName, setDisplayName] = useState("");
  const [nickname, setNickname] = useState("");
  const [originLocation, setOriginLocation] = useState("");
  const [occupation, setOccupation] = useState("");
  const [keyDecision, setKeyDecision] = useState("");
  const [regret, setRegret] = useState("");
  const [ambition, setAmbition] = useState("");
  const [signature, setSignature] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [processingStep, setProcessingStep] = useState(0);

  const turnPage = (next: 0 | 1 | 2 | 3 | 4) => {
    setError(null);
    if (next > page) {
      if (page === 1 && displayName.trim().length < 2) {
        setError("Please enter your display name before turning the page.");
        return;
      }
      if (page === 2 && keyDecision.trim().length < 6) {
        setError("Record at least one meaningful turning point or life decision.");
        return;
      }
    }
    setDirection(next > page ? 1 : -1);
    doolAudio.playPageTurn();
    setPage(next);
  };

  const handleIdentifyEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = email.trim();
    if (!trimmed.includes("@") || !trimmed.includes(".")) {
      setError("Enter a valid email address so the Department can locate or create your file.");
      return;
    }

    setCheckingEmail(true);
    try {
      const res = await fetch("/api/auth/identify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to search the registry right now.");
        return;
      }

      if (data.exists) {
        doolAudio.playStampThud();
        setExistingMatch({
          subjectCode: data.subjectCode,
          originRealityCode: data.originRealityCode || "R01",
          status: data.status || "ACTIVE",
        });
      } else {
        setExistingMatch(null);
        setDirection(1);
        doolAudio.playPageTurn();
        setPage(1);
      }
    } catch {
      setError("Unable to reach the Department registry.");
    } finally {
      setCheckingEmail(false);
    }
  };

  const handleReturningUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!returningPassword) {
      setError("Enter your archive passphrase to unseal your dossier.");
      return;
    }

    setLoggingIn(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password: returningPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Passphrase did not match the sealed file.");
        setLoggingIn(false);
        return;
      }

      doolAudio.playUnlockMechanism();
      onReturningLoginSuccess();
    } catch {
      setError("Network error while unsealing your existing file.");
      setLoggingIn(false);
    }
  };

  const handleSubmitRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (signature.trim().length < 2) {
      setError("Please sign the bottom of Form 001-A.");
      return;
    }
    if (password.length < 6) {
      setError("Set a private passphrase (at least 6 characters) so you can return later.");
      return;
    }

    setSubmitting(true);
    setProcessingStep(0);
    doolAudio.playStampThud();

    const stepInterval = window.setInterval(() => {
      setProcessingStep((prev) =>
        prev < PROCESSING_MESSAGES.length - 1 ? prev + 1 : prev
      );
    }, 760);

    try {
      const res = await fetch("/api/onboarding/register-subject", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
          displayName: displayName.trim(),
          nickname: nickname.trim(),
          originLocation: originLocation.trim(),
          occupation: occupation.trim(),
          keyDecision: keyDecision.trim(),
          regret: regret.trim(),
          ambition: ambition.trim(),
          signature: signature.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        window.clearInterval(stepInterval);
        setSubmitting(false);
        setError(data.error || "Unable to seal Form 001-A.");
        return;
      }

      window.setTimeout(() => {
        window.clearInterval(stepInterval);
        setProcessingStep(PROCESSING_MESSAGES.length - 1);
        doolAudio.playStampThud();
        window.setTimeout(() => {
          onRegistered(data.subject);
        }, 720);
      }, 1800);
    } catch {
      window.clearInterval(stepInterval);
      setSubmitting(false);
      setError("Network error while communicating with the Department Registrar.");
    }
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center p-3 sm:p-6 md:p-10 bg-[#120b08] overflow-hidden">
      {/* Warm Pixar Observatory Backdrop */}
      <div
        className="pointer-events-none fixed inset-0 bg-cover bg-center opacity-35 blur-[2px]"
        style={{ backgroundImage: "url('/art/opening-desk.jpg')" }}
      />

      {/* STEAMPUNK GLOWING BRASS PROCESSING MACHINE (Exact Image 1 Row 1 Col 3!) */}
      {submitting ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative z-10 w-full max-w-2xl rounded-2xl border-4 border-[#9e6e35] bg-gradient-to-b from-[#3c2416] via-[#27160d] to-[#1a0e08] p-6 sm:p-9 shadow-desk text-center"
        >
          <div className="font-serif text-2xl sm:text-3xl tracking-[0.14em] uppercase text-[#fde3a7] font-bold drop-shadow">
            CROSS-REFERENCING POSSIBLE TIMELINES…
          </div>

          <div className="mt-6 rounded-xl bg-gradient-to-b from-[#fff3d2] to-[#e9cd9b] border-4 border-[#7a4f23] p-5 sm:p-6 shadow-[0_0_45px_rgba(250,200,110,0.35)] space-y-3 text-left">
            {PROCESSING_MESSAGES.map((msg, idx) => {
              const done = idx <= processingStep;
              return (
                <motion.div
                  key={msg}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: done ? 1 : 0.28, x: 0 }}
                  className="flex items-center justify-between gap-3 border-b border-[#8e6334]/25 pb-2 last:border-b-0 last:pb-0"
                >
                  <span className="font-serif text-lg text-[#2c1a0e] font-semibold">
                    {msg}
                  </span>
                  <span
                    className={`h-6 w-6 rounded-full flex items-center justify-center border ${
                      done
                        ? "bg-emerald-700 border-emerald-900 text-white"
                        : "bg-black/10 border-[#7a4f23]/40 text-transparent"
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </span>
                </motion.div>
              );
            })}
          </div>

          <p className="mt-5 font-mono text-xs tracking-[0.24em] text-[#e5be7d] uppercase animate-pulse">
            GENERATING SUBJECT DOSSIER &amp; FIVE ALTERNATE EXISTENCES
          </p>
        </motion.div>
      ) : (
        /* OPEN VINTAGE LEATHER-BOUND BOOK REGISTRATION (Exact Image 1 Row 1 Col 2!) */
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 w-full max-w-4xl"
          style={{ perspective: "2000px" }}
        >
          <div className="rounded-xl bg-[#341f13] p-2.5 sm:p-4 shadow-desk border-2 border-[#b58443]/60">
            <div className="relative archival-paper rounded-[4px] shadow-paper border border-[#9f855c] overflow-hidden min-h-[590px] flex flex-col justify-between">
              <div className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-[#2c1b0f]/35 via-[#3f2818]/10 to-transparent" />

              {/* Top Header Matching Exact Image 1 Row 1 Col 2 */}
              <div className="relative z-10 px-6 sm:px-12 pt-7 pb-4 border-b-2 border-[#6e4a27]/35 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <Stamp
                    label={existingMatch ? "FILE FOUND" : "D.O.O.L."}
                    tone={existingMatch ? "emerald" : "crimson"}
                    size="sm"
                    rotate={-8}
                  />
                  <div>
                    <div className="font-serif text-xl sm:text-2xl font-bold text-[#22160d] tracking-wider leading-none">
                      D.O.O.L.
                    </div>
                    <div className="font-mono text-[10px] tracking-[0.2em] text-[#5e4128] uppercase mt-0.5">
                      {page === 0
                        ? "SUBJECT REGISTRY CHECK — FOLIO 00"
                        : "SUBJECT REGISTRATION RECORD — FORM 001-A"}
                    </div>
                  </div>
                </div>

                <span className="font-mono text-xs text-[#6e4a27] font-bold">
                  {page === 0 ? "EMAIL CHECK" : `PAGE 0${page} / 04`}
                </span>
              </div>

              {page === 0 ? (
                /* FOLIO 00: EMAIL-FIRST RETURNING / NEW SUBJECT CHECK */
                <div className="relative z-10 flex-1 grid grid-cols-1 md:grid-cols-[200px_1fr] gap-8 items-center px-6 sm:px-12 py-8">
                  {/* Pinned Mystery Silhouette Card (Exact Image 1 Col 2!) */}
                  <div className="hidden md:flex flex-col items-center">
                    <div className="w-44 h-56 rounded-sm bg-[#2b221c] border-[6px] border-[#f4ead5] shadow-lg -rotate-2 flex flex-col items-center justify-center relative">
                      <span className="font-serif text-7xl text-[#d6b98b]/80 font-bold">
                        ?
                      </span>
                      <span className="mt-2 font-mono text-[9px] tracking-[0.22em] text-[#c7a97a] uppercase">
                        UNIDENTIFIED
                      </span>
                    </div>
                  </div>

                  <div className="space-y-5">
                    <div>
                      <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#22160d] leading-tight">
                        Let us check if the Department already holds your file.
                      </h1>
                      <p className="mt-2 font-serif italic text-base text-[#5a412d]">
                        &ldquo;Returning subjects enter with their email to immediately recover all saved progress. First-time subjects continue straight into Form 001-A.&rdquo;
                      </p>
                    </div>

                    {!existingMatch ? (
                      <form onSubmit={handleIdentifyEmail} className="space-y-4">
                        <div>
                          <label className="flex items-center gap-2 font-mono text-xs tracking-[0.18em] uppercase text-[#22160d] font-bold">
                            <Mail className="h-3.5 w-3.5 text-dool-burgundy" />
                            Archival Email *
                          </label>
                          <input
                            type="email"
                            required
                            autoFocus
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@example.com"
                            className="ink-input w-full py-2.5 mt-1.5 font-serif text-2xl"
                          />
                        </div>

                        {error && (
                          <div className="p-3 rounded bg-dool-burgundy/15 border border-dool-burgundy/50 font-mono text-xs text-dool-burgundy">
                            {error}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                          <button
                            type="button"
                            onClick={onBackToDesk}
                            className="inline-flex items-center gap-2 font-mono text-xs uppercase text-[#5e4128] hover:text-[#22160d]"
                          >
                            <ArrowLeft className="h-4 w-4" />
                            Return to Desk
                          </button>

                          <button
                            type="submit"
                            disabled={checkingEmail}
                            className="inline-flex items-center gap-2 px-6 py-2.5 rounded bg-[#5e381d] hover:bg-[#794724] text-[#fff4de] font-serif text-lg tracking-wider border-2 border-[#c89652] shadow-md disabled:opacity-50"
                          >
                            {checkingEmail ? "Searching..." : "Continue"}
                            <ArrowRight className="h-4 w-4" />
                          </button>
                        </div>
                      </form>
                    ) : (
                      <motion.form
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        onSubmit={handleReturningUnlock}
                        className="space-y-4"
                      >
                        <div className="p-4 rounded bg-emerald-950/10 border-l-4 border-emerald-800 space-y-1">
                          <div className="font-mono text-xs font-bold text-emerald-900 uppercase">
                            WELCOME BACK — FILE {existingMatch.subjectCode} LOCATED
                          </div>
                          <p className="font-serif italic text-sm text-[#4a3423]">
                            Enter your passphrase for <strong>{email}</strong> to restore your dossier, alternate selves, cases, and Watson&apos;s memory.
                          </p>
                        </div>

                        <div>
                          <label className="flex items-center gap-2 font-mono text-xs tracking-[0.18em] uppercase text-[#22160d] font-bold">
                            <KeyRound className="h-3.5 w-3.5 text-dool-burgundy" />
                            Archive Passphrase *
                          </label>
                          <input
                            type="password"
                            required
                            autoFocus
                            value={returningPassword}
                            onChange={(e) => setReturningPassword(e.target.value)}
                            placeholder="Enter passphrase"
                            className="ink-input w-full py-2.5 mt-1 font-mono text-base"
                          />
                        </div>

                        {error && (
                          <div className="p-3 rounded bg-dool-burgundy/15 border border-dool-burgundy/50 font-mono text-xs text-dool-burgundy">
                            {error}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setExistingMatch(null);
                              setReturningPassword("");
                              setError(null);
                            }}
                            className="inline-flex items-center gap-2 font-mono text-xs uppercase text-[#5e4128] hover:text-[#22160d]"
                          >
                            <ArrowLeft className="h-4 w-4" />
                            Different Email
                          </button>

                          <button
                            type="submit"
                            disabled={loggingIn}
                            className="inline-flex items-center gap-2 px-6 py-2.5 rounded bg-dool-burgundy hover:bg-[#5e1f1e] text-[#fff4de] font-serif text-lg border-2 border-[#d59e58] shadow-md disabled:opacity-50"
                          >
                            {loggingIn ? "Restoring..." : "Open My Dossier"}
                            <ArrowRight className="h-4 w-4" />
                          </button>
                        </div>
                      </motion.form>
                    )}
                  </div>
                </div>
              ) : (
                /* PAGES 1–4: MULTI-PAGE PHYSICAL FORM 001-A */
                <form
                  onSubmit={handleSubmitRegistration}
                  className="relative z-10 flex-1 flex flex-col justify-between"
                >
                  <div className="px-6 sm:px-12 py-6 flex-1">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.div
                        key={page}
                        initial={{
                          opacity: 0,
                          rotateY: direction > 0 ? 16 : -16,
                          x: direction > 0 ? 28 : -28,
                        }}
                        animate={{ opacity: 1, rotateY: 0, x: 0 }}
                        exit={{
                          opacity: 0,
                          rotateY: direction > 0 ? -16 : 16,
                          x: direction > 0 ? -28 : 28,
                        }}
                        transition={{ duration: 0.35 }}
                        style={{ transformOrigin: "left center" }}
                      >
                        {page === 1 && (
                          <div className="grid grid-cols-1 md:grid-cols-[185px_1fr] gap-7 items-start">
                            <div className="hidden md:flex flex-col items-center">
                              <div className="w-40 h-52 rounded-sm bg-[#2b221c] border-[6px] border-[#f4ead5] shadow-md -rotate-2 flex flex-col items-center justify-center">
                                <span className="font-serif text-6xl text-[#d6b98b]/80 font-bold">
                                  ?
                                </span>
                                <span className="mt-2 font-mono text-[9px] text-[#c7a97a]">
                                  NEW SUBJECT
                                </span>
                              </div>
                            </div>

                            <div className="space-y-5">
                              <div>
                                <div className="inline-block font-mono text-[10px] bg-dool-ink/10 px-2.5 py-0.5 rounded text-dool-ink mb-2">
                                  LINKED EMAIL: {email}
                                </div>
                                <h1 className="font-serif text-3xl font-bold text-[#22160d]">
                                  Before we can investigate other lives, we must establish yours.
                                </h1>
                                <p className="mt-1 font-serif italic text-sm text-[#5a412d]">
                                  Creative personalization inputs used to generate your interactive multiverse dossier and five alternate selves.
                                </p>
                              </div>

                              <div>
                                <label className="font-mono text-xs uppercase font-bold text-[#22160d]">
                                  Display Name *
                                </label>
                                <input
                                  type="text"
                                  required
                                  value={displayName}
                                  onChange={(e) => setDisplayName(e.target.value)}
                                  placeholder="e.g., Alex"
                                  className="ink-input w-full py-2 mt-1 font-serif italic text-2xl"
                                />
                              </div>

                              <div className="grid sm:grid-cols-2 gap-4">
                                <div>
                                  <label className="font-mono text-xs uppercase text-[#5e4128]">
                                    Nickname (Optional)
                                  </label>
                                  <input
                                    type="text"
                                    value={nickname}
                                    onChange={(e) => setNickname(e.target.value)}
                                    placeholder="Alias"
                                    className="ink-input w-full py-2 mt-1 font-serif text-lg"
                                  />
                                </div>
                                <div>
                                  <label className="font-mono text-xs uppercase text-[#5e4128]">
                                    Origin / Location (Optional)
                                  </label>
                                  <input
                                    type="text"
                                    value={originLocation}
                                    onChange={(e) => setOriginLocation(e.target.value)}
                                    placeholder="City or hometown"
                                    className="ink-input w-full py-2 mt-1 font-serif text-lg"
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {page === 2 && (
                          <div className="space-y-5 max-w-2xl mx-auto">
                            <h2 className="font-serif text-3xl font-bold text-[#22160d]">
                              The Turning Point That Anchored R01
                            </h2>
                            <div>
                              <label className="font-mono text-xs uppercase text-[#5e4128]">
                                Current Occupation or Craft (Optional)
                              </label>
                              <input
                                type="text"
                                value={occupation}
                                onChange={(e) => setOccupation(e.target.value)}
                                placeholder="What you spend your days doing"
                                className="ink-input w-full py-2 mt-1 font-serif text-xl"
                              />
                            </div>
                            <div>
                              <label className="font-mono text-xs uppercase font-bold text-[#22160d]">
                                The Most Important Life Decision You Made *
                              </label>
                              <textarea
                                rows={4}
                                required
                                value={keyDecision}
                                onChange={(e) => setKeyDecision(e.target.value)}
                                placeholder="e.g., A bold career choice, moving to a new city, or walking away from the safe road..."
                                className="ink-input w-full py-2.5 mt-1.5 font-serif italic text-xl resize-none"
                              />
                            </div>
                          </div>
                        )}

                        {page === 3 && (
                          <div className="space-y-5 max-w-2xl mx-auto">
                            <div className="flex items-center justify-between">
                              <h2 className="font-serif text-3xl font-bold text-[#22160d]">
                                Unlived Echoes (Optional)
                              </h2>
                              <button
                                type="button"
                                onClick={() => turnPage(4)}
                                className="inline-flex items-center gap-1.5 font-mono text-xs uppercase text-dool-burgundy hover:underline"
                              >
                                <SkipForward className="h-3.5 w-3.5" />
                                Skip Page
                              </button>
                            </div>
                            <div>
                              <label className="font-mono text-xs uppercase text-[#5e4128]">
                                One Thing You Wish Had Happened Differently
                              </label>
                              <textarea
                                rows={3}
                                value={regret}
                                onChange={(e) => setRegret(e.target.value)}
                                placeholder="Optional..."
                                className="ink-input w-full py-2 mt-1.5 font-serif italic text-lg resize-none"
                              />
                            </div>
                            <div>
                              <label className="font-mono text-xs uppercase text-[#5e4128]">
                                An Ambition or Life You Imagine For Yourself
                              </label>
                              <textarea
                                rows={3}
                                value={ambition}
                                onChange={(e) => setAmbition(e.target.value)}
                                placeholder="Optional..."
                                className="ink-input w-full py-2 mt-1.5 font-serif italic text-lg resize-none"
                              />
                            </div>
                          </div>
                        )}

                        {page === 4 && (
                          <div className="space-y-5 max-w-2xl mx-auto">
                            <h2 className="font-serif text-3xl font-bold text-[#22160d]">
                              Seal Your Private Subject File
                            </h2>
                            <div className="p-4 rounded bg-[#d9c49d]/60 border border-[#8e6638]/40 space-y-3">
                              <div className="font-mono text-xs text-[#4a321d]">
                                ACCOUNT EMAIL: <strong>{email}</strong>
                              </div>
                              <div>
                                <label className="flex items-center gap-1.5 font-mono text-xs uppercase font-bold text-[#22160d]">
                                  <Lock className="h-3.5 w-3.5 text-dool-burgundy" />
                                  Set Private Passphrase * (min 6 chars)
                                </label>
                                <input
                                  type="password"
                                  required
                                  minLength={6}
                                  value={password}
                                  onChange={(e) => setPassword(e.target.value)}
                                  placeholder="••••••••"
                                  className="ink-input w-full py-2 mt-1 font-mono text-sm"
                                />
                              </div>
                            </div>
                            <div>
                              <label className="flex items-center gap-1.5 font-mono text-xs uppercase font-bold text-[#22160d]">
                                <Feather className="h-3.5 w-3.5 text-dool-burgundy" />
                                Subject Ink Signature *
                              </label>
                              <input
                                type="text"
                                required
                                value={signature}
                                onChange={(e) => setSignature(e.target.value)}
                                placeholder={displayName || "Sign your name"}
                                className="ink-input w-full py-2.5 mt-1 font-serif italic text-3xl text-[#22160d]"
                              />
                            </div>
                          </div>
                        )}
                      </motion.div>
                    </AnimatePresence>

                    {error && (
                      <div className="mt-4 p-3 rounded bg-dool-burgundy/15 border border-dool-burgundy/50 font-mono text-xs text-dool-burgundy">
                        {error}
                      </div>
                    )}
                  </div>

                  {/* Bottom Physical Page Turn Bar */}
                  <div className="px-6 sm:px-12 py-4 border-t border-[#6e4a27]/30 bg-[#decba9]/70 flex items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => turnPage((page - 1) as 0 | 1 | 2 | 3)}
                      className="inline-flex items-center gap-2 font-mono text-xs uppercase text-[#5e4128] hover:text-[#22160d]"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      {page === 1 ? "Change Email" : "Previous"}
                    </button>

                    {page < 4 ? (
                      <button
                        type="button"
                        onClick={() => turnPage((page + 1) as 1 | 2 | 3 | 4)}
                        className="inline-flex items-center gap-2 px-6 py-2 rounded bg-[#5e381d] hover:bg-[#794724] text-[#fff4de] font-serif text-lg border-2 border-[#c89652] shadow-md"
                      >
                        Next
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    ) : (
                      <button
                        type="submit"
                        className="inline-flex items-center gap-2 px-7 py-2.5 rounded bg-dool-burgundy hover:bg-[#5e1f1e] text-[#fff4de] font-serif text-lg border-2 border-[#d59e58] shadow-md"
                      >
                        Establish Record
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </form>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
