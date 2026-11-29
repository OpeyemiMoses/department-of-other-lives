"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Paperclip } from "lucide-react";
import { Stamp } from "@/components/ui/Stamp";
import { RedactedText } from "@/components/ui/RedactedText";
import { IllustratedPortrait } from "@/components/art/IllustratedPortrait";
import { RegisteredSubjectData } from "./BookRegistrationForm";
import { doolAudio } from "@/lib/audio";

interface SubjectDossierRevealProps {
  subject: RegisteredSubjectData;
  onProceedToDepartment: () => void;
}

export function SubjectDossierReveal({
  subject,
  onProceedToDepartment,
}: SubjectDossierRevealProps) {
  const [pullingOut, setPullingOut] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => doolAudio.playStampThud(), 300);
    return () => window.clearTimeout(t);
  }, []);

  const handleProceed = () => {
    setPullingOut(true);
    doolAudio.playBookOpen();
    window.setTimeout(() => {
      onProceedToDepartment();
    }, 760);
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center p-4 sm:p-8 bg-[#120b08] overflow-hidden">
      <div
        className="pointer-events-none fixed inset-0 bg-cover bg-center opacity-35 blur-[2px]"
        style={{ backgroundImage: "url('/art/office-hall.jpg')" }}
      />

      <motion.div
        initial={{ opacity: 0, scale: 1.06, y: 18 }}
        animate={
          pullingOut
            ? { opacity: 0, scale: 0.76, y: 36, filter: "blur(4px)" }
            : { opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }
        }
        transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-4xl"
      >
        <div className="parchment-clipboard rounded-lg p-6 sm:p-10 relative overflow-hidden">
          <div className="pointer-events-none absolute top-4 right-7 text-[#5e4128]/60 rotate-12">
            <Paperclip className="h-7 w-7" />
          </div>

          <motion.div
            initial={{ scale: 1.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.25, duration: 0.32 }}
            className="absolute top-6 right-14 sm:right-20 z-20"
          >
            <Stamp label="SUBJECT FILE" tone="crimson" size="md" rotate={-7} />
          </motion.div>

          {/* Header */}
          <div className="border-b-2 border-[#6b4728]/35 pb-4">
            <div className="font-serif text-2xl font-bold text-[#22160d] tracking-wider">
              D.O.O.L. — SUBJECT DOSSIER
            </div>
            <p className="font-typewriter text-xs text-dool-burgundy mt-0.5">
              CLASSIFICATION: CONFIDENTIAL • RECORD ESTABLISHED
            </p>
          </div>

          {/* Portrait + Exact Image 1 / Image 3 Dossier Fields */}
          <div className="mt-7 grid grid-cols-1 md:grid-cols-[185px_1fr] gap-7 items-start">
            <div className="flex flex-col items-center">
              <div className="relative w-44 aspect-[4/5] p-1.5 bg-[#f7eedb] shadow-lg -rotate-2 border border-[#7c5834]/40">
                <IllustratedPortrait
                  variant="subject"
                  name={subject.displayName}
                  realityCode={subject.originRealityCode}
                  className="h-full w-full"
                />
              </div>
              <span className="mt-2 font-mono text-[10px] tracking-[0.2em] text-[#5c4028]">
                {subject.subjectCode}
              </span>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#e2cda6]/65 p-4 rounded border border-[#8e6638]/35 text-sm">
                <div>
                  <span className="block font-mono text-[10px] uppercase text-[#66462b]">
                    Name
                  </span>
                  <span className="font-serif italic text-2xl font-bold text-[#22160d]">
                    {subject.displayName}
                  </span>
                </div>
                <div>
                  <span className="block font-mono text-[10px] uppercase text-[#66462b]">
                    Subject ID
                  </span>
                  <span className="font-mono text-sm font-bold text-dool-burgundy">
                    {subject.subjectCode}
                  </span>
                </div>
                <div>
                  <span className="block font-mono text-[10px] uppercase text-[#66462b]">
                    Original Reality
                  </span>
                  <span className="font-serif text-base font-bold text-[#22160d]">
                    {subject.originRealityCode} — The Original
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div>
                    <span className="block font-mono text-[10px] uppercase text-[#66462b]">
                      Status
                    </span>
                    <span className="inline-block mt-0.5 px-2.5 py-0.5 rounded-sm bg-emerald-700 text-white font-mono text-[11px] font-bold tracking-wider">
                      {subject.status}
                    </span>
                  </div>
                  <div>
                    <span className="block font-mono text-[10px] uppercase text-[#66462b]">
                      Observation
                    </span>
                    <span className="inline-block mt-0.5 px-2.5 py-0.5 rounded-sm bg-[#2b5876] text-white font-mono text-[11px] font-bold tracking-wider">
                      {subject.observationStatus}
                    </span>
                  </div>
                </div>
                <div>
                  <span className="block font-mono text-[10px] uppercase text-[#66462b]">
                    Alternate Existences
                  </span>
                  <span className="font-mono text-base font-bold text-dool-burgundy">
                    0{subject.alternateLives?.length ?? 5} DETECTED
                  </span>
                </div>
                <div>
                  <span className="block font-mono text-[10px] uppercase text-[#66462b]">
                    Assigned Companion
                  </span>
                  <span className="font-serif text-base font-bold text-[#22160d]">
                    WATSON
                  </span>
                </div>
              </div>

              <p className="font-serif text-[16px] leading-relaxed text-[#22160d] whitespace-pre-line">
                {subject.biography}
              </p>

              <div className="p-3.5 rounded bg-dool-burgundy/10 border-l-4 border-dool-burgundy space-y-1.5">
                <div className="font-typewriter text-xs text-dool-burgundy">
                  DEPARTMENT NOTE: {subject.departmentNote}
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#5c4028]">
                  <span>PRIOR OPENING SIGNATURE:</span>
                  <RedactedText
                    text="E. KESTREL // ANNEX R19 — 19 NOV 1974"
                    revealable
                    onPaper
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-7 pt-5 border-t-2 border-[#6b4728]/35 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <div className="font-typewriter text-sm tracking-[0.16em] text-dool-burgundy uppercase font-bold">
                YOUR FILE HAS BEEN OPENED.
              </div>
              <p className="font-serif italic text-sm text-[#5c4028]">
                Watson is waiting on his red CLASSIFIED book in the Main Office.
              </p>
            </div>

            <button
              type="button"
              onClick={handleProceed}
              className="gold-bevel-btn inline-flex items-center gap-2.5 px-7 py-3 rounded-sm font-serif text-base font-bold tracking-[0.16em] uppercase"
            >
              Proceed to the Department
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
