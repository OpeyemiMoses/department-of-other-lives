"use client";

import React, { useEffect, useState } from "react";
import { Stamp } from "@/components/ui/Stamp";
import { RedactedText } from "@/components/ui/RedactedText";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { IllustratedPortrait } from "@/components/art/IllustratedPortrait";
import { ManhuntStatePayload } from "@/lib/manhunt-types";
import { doolAudio } from "@/lib/audio";

interface SubjectFull {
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
  personalTimeline: Array<{ year: string; title: string; detail: string }>;
  discoveries: Array<{
    id: string;
    title: string;
    detail: string;
    realityCode?: string;
  }>;
  caseDecisions: Array<{
    id: string;
    choiceLabel: string;
    consequenceSummary: string;
    worldImpactTag: string;
    case: { code: string; title: string };
  }>;
  watsonRelationship?: {
    trustScore: number;
    rememberedFacts: string[];
  } | null;
}

interface MyFileViewProps {
  onManhuntUpdated?: (heat: number, watsonReaction?: string) => void;
}

export function MyFileView({ onManhuntUpdated }: MyFileViewProps = {}) {
  const [subject, setSubject] = useState<SubjectFull | null>(null);
  const [manhunt, setManhunt] = useState<ManhuntStatePayload | null>(null);
  const [driftBusy, setDriftBusy] = useState(false);
  const [driftNotice, setDriftNotice] = useState<string | null>(null);
  const [tab, setTab] = useState<"overview" | "timeline" | "decisions" | "observations">("overview");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/subject", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/world/manhunt", { cache: "no-store" })
        .then((r) => r.json())
        .catch(() => ({})),
    ])
      .then(([sData, mData]) => {
        if (sData.subject) setSubject(sData.subject);
        if (mData.manhunt) setManhunt(mData.manhunt);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleIdentityAction = async (action: "REANCHOR_R01" | "ABANDON_R01") => {
    setDriftBusy(true);
    setDriftNotice(null);
    doolAudio.playStampThud();
    try {
      const res = await fetch("/api/world/manhunt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "IDENTITY", action }),
      });
      const data = await res.json();
      if (res.ok && data.proposal) {
        if (data.proposal.manhunt) {
          setManhunt(data.proposal.manhunt);
          onManhuntUpdated?.(data.proposal.manhunt.heat ?? 0);
        }
        setDriftNotice(data.proposal.message);
      }
    } finally {
      setDriftBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="p-10 text-center font-mono text-xs text-dool-muted">
        UNSEALING SUBJECT BINDER...
      </div>
    );
  }

  if (!subject) return null;

  const timeline = Array.isArray(subject.personalTimeline)
    ? subject.personalTimeline
    : [];
  const discoveries = Array.isArray(subject.discoveries)
    ? subject.discoveries
    : [];
  const watsonFacts = Array.isArray(subject.watsonRelationship?.rememberedFacts)
    ? subject.watsonRelationship!.rememberedFacts
    : [];

  return (
    <div className="space-y-5 pb-28">
      {/* Manila Folder Tabs */}
      <div className="flex flex-wrap items-end gap-1.5 pl-2">
        {(
          [
            { id: "overview", label: "01. Overview" },
            { id: "timeline", label: "02. Original Timeline" },
            { id: "decisions", label: "03. Rulings & Consequences" },
            { id: "observations", label: "04. Department Notes" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-t-md font-mono text-xs uppercase tracking-wider border-t border-x transition-colors ${
              tab === t.id
                ? "bg-[#e6d7bb] text-dool-ink border-[#9e855c] font-bold -mb-px relative z-10"
                : "bg-[#251a14] text-dool-muted border-dool-gold/25 hover:text-dool-paper"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Physical Archival Paper Binder */}
      <div className="relative archival-paper rounded-b-md rounded-tr-md shadow-desk border border-[#9e855c] p-6 sm:p-9">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-dool-ink/25 pb-5">
          <div>
            <div className="font-mono text-[10px] tracking-[0.26em] text-dool-inkFaded uppercase">
              PRIVATE SUBJECT ARCHIVE // ISOLATED RECORD
            </div>
            <h1 className="mt-1 font-serif text-3xl sm:text-4xl font-bold text-dool-ink">
              {subject.displayName}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-3 font-mono text-xs text-dool-burgundy">
              <span>{subject.subjectCode}</span>
              <span>•</span>
              <span>ANCHOR: {subject.originRealityCode}</span>
              <span>•</span>
              <span>OBSERVATION: {subject.observationStatus}</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {manhunt?.activeVerdictStamp && (
              <Stamp
                label={manhunt.activeVerdictStamp.slice(0, 26)}
                tone={
                  manhunt.activeVerdictStamp.includes("ACQUITTED")
                    ? "emerald"
                    : "crimson"
                }
                size="sm"
                rotate={4}
              />
            )}
            <Stamp label="CONFIDENTIAL" tone="crimson" size="md" rotate={-5} />
          </div>
        </div>

        {tab === "overview" && (
          <div className="mt-7 grid grid-cols-1 md:grid-cols-[180px_1fr] gap-7">
            <div className="space-y-3">
              <div className="aspect-[4/5] p-1.5 bg-[#f4ead5] border border-dool-ink/25 shadow-md -rotate-1">
                <IllustratedPortrait
                  variant="subject"
                  name={subject.displayName}
                  realityCode={subject.originRealityCode}
                  className="h-full w-full"
                />
              </div>
              <div className="text-center font-serif italic text-xl text-dool-ink border-b border-dool-ink/30 pb-1">
                {subject.signature}
              </div>
              <div className="text-center font-mono text-[9px] tracking-[0.2em] text-dool-inkFaded uppercase">
                VERIFIED INK SIGNATURE
              </div>
            </div>

            <div className="space-y-5">
              <div>
                <h2 className="font-mono text-[11px] tracking-[0.22em] uppercase text-dool-inkFaded mb-1.5">
                  Biographical Dossier
                </h2>
                <p className="font-serif text-[16px] leading-relaxed text-dool-ink whitespace-pre-line">
                  {subject.biography}
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-4 bg-dool-ink/[0.045] p-4 rounded-sm border border-dool-ink/15 text-sm">
                <div>
                  <span className="block font-mono text-[10px] uppercase text-dool-inkFaded">
                    Origin / Location
                  </span>
                  {manhunt?.identityDrift &&
                  manhunt.identityDrift.contaminations.length > 0 ? (
                    <div className="space-y-0.5">
                      <span className="font-serif text-sm line-through decoration-[#8c1d18] decoration-2 text-dool-inkFaded block">
                        {subject.originLocation || "Unlisted Coordinate"}
                      </span>
                      <span className="font-serif text-base font-semibold text-[#7e1915] block">
                        {manhunt.identityDrift.abandonedR01
                          ? "ANCHOR SEVERED (COMPOSITE DRIFTER)"
                          : `Contaminated by ${manhunt.identityDrift.contaminations[0].fromReality}`}
                      </span>
                    </div>
                  ) : (
                    <span className="font-serif text-base text-dool-ink">
                      {subject.originLocation || "Unlisted Coordinate"}
                    </span>
                  )}
                </div>
                <div>
                  <span className="block font-mono text-[10px] uppercase text-dool-inkFaded">
                    Current Craft
                  </span>
                  <span className="font-serif text-base text-dool-ink">
                    {manhunt?.stolenLives && manhunt.stolenLives.length > 0
                      ? `${manhunt.stolenLives[0].title} (Usurped from ${manhunt.stolenLives[0].realityCode})`
                      : subject.occupation || "Undocumented"}
                  </span>
                </div>
                <div className="sm:col-span-2">
                  <span className="block font-mono text-[10px] uppercase text-dool-burgundy">
                    Primary Divergence Decision
                  </span>
                  <span className="font-serif text-base text-dool-ink">
                    &ldquo;{subject.keyDecision}&rdquo;
                  </span>
                </div>
                {subject.regret && (
                  <div>
                    <span className="block font-mono text-[10px] uppercase text-dool-inkFaded">
                      Recorded Counter-Wish
                    </span>
                    <span className="font-serif italic text-sm text-dool-ink">
                      {subject.regret}
                    </span>
                  </div>
                )}
                {subject.ambition && (
                  <div>
                    <span className="block font-mono text-[10px] uppercase text-dool-inkFaded">
                      Imagined Horizon
                    </span>
                    <span className="font-serif italic text-sm text-dool-ink">
                      {subject.ambition}
                    </span>
                  </div>
                )}
              </div>

              {/* IDENTITY CONTAMINATION BOX (BLEEDS INTO YOUR FILE WHEN YOU STEAL LIVES) */}
              {manhunt?.identityDrift &&
                manhunt.identityDrift.contaminations.length > 0 && (
                  <div className="p-4 rounded-[2px] bg-[#8c1d18]/10 border-2 border-[#8c1d18]/60 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#7a1814]">
                        Identity Contamination Detected · Drift Level{" "}
                        {manhunt.identityDrift.level}/5
                      </div>
                      <span className="font-mono text-[10px] uppercase px-2 py-0.5 bg-[#7a1814] text-[#fff2dc]">
                        {manhunt.identityDrift.abandonedR01
                          ? "R01 Abandoned"
                          : "Original File Mutating"}
                      </span>
                    </div>
                    <p className="font-serif text-sm text-[#3d1c17]">
                      Stealing other timelines has started overwriting your original R01 dossier with their reflexes, speech patterns, and history:
                    </p>
                    <ul className="space-y-1.5">
                      {manhunt.identityDrift.contaminations.map((c, idx) => (
                        <li
                          key={idx}
                          className="p-2.5 bg-[#f4ead2]/80 border-l-2 border-[#8c1d18] text-xs font-serif text-[#29160d]"
                        >
                          <span className="font-mono text-[10px] font-bold uppercase text-[#8c1d18] mr-2">
                            [{c.fromReality} · {c.fromName}]
                          </span>
                          {c.trait}
                        </li>
                      ))}
                    </ul>
                    {driftNotice && (
                      <div className="font-mono text-xs text-[#691c17] font-bold">
                        {driftNotice}
                      </div>
                    )}
                    <div className="flex flex-wrap gap-2.5 pt-1">
                      <button
                        type="button"
                        disabled={driftBusy}
                        onClick={() => handleIdentityAction("REANCHOR_R01")}
                        className="px-3.5 py-2 rounded-[2px] bg-[#2a3b2c] hover:bg-[#354c38] text-[#eef7ee] font-mono text-[11px] uppercase tracking-wider font-bold cursor-pointer disabled:opacity-50"
                      >
                        Re-Anchor in R01
                      </button>
                      {!manhunt.identityDrift.abandonedR01 && (
                        <button
                          type="button"
                          disabled={driftBusy}
                          onClick={() => handleIdentityAction("ABANDON_R01")}
                          className="px-3.5 py-2 rounded-[2px] bg-[#6e1a16] hover:bg-[#87211c] text-[#fff1dc] font-mono text-[11px] uppercase tracking-wider font-bold cursor-pointer disabled:opacity-50"
                        >
                          Abandon R01 Forever
                        </button>
                      )}
                    </div>
                  </div>
                )}
            </div>
          </div>
        )}

        {tab === "timeline" && (
          <div className="mt-7 space-y-4">
            {timeline.map((item, idx) => (
              <div
                key={idx}
                className="relative pl-6 border-l-2 border-dool-burgundy/60 pb-2"
              >
                <span className="absolute -left-[7px] top-1 h-3 w-3 rounded-full bg-dool-burgundy border-2 border-[#e6d7bb]" />
                <div className="font-mono text-[11px] tracking-widest uppercase text-dool-burgundy font-bold flex items-center gap-2">
                  <span>{item.year}</span>
                  {item.year === "1998" &&
                    item.title.toLowerCase().includes("alibi") && (
                      <span className="px-1.5 py-0.5 bg-[#7a1814] text-[#fff2dc] text-[9px]">
                        BARNABY FORGED ALIBI
                      </span>
                    )}
                </div>
                <h3 className="font-serif text-xl font-semibold text-dool-ink mt-0.5">
                  {item.title}
                </h3>
                <p className="text-sm text-dool-inkFaded mt-1">{item.detail}</p>
              </div>
            ))}
          </div>
        )}

        {tab === "decisions" && (
          <div className="mt-7 space-y-4">
            {subject.caseDecisions.length === 0 ? (
              <div className="p-6 border border-dashed border-dool-ink/30 rounded-sm text-center font-serif italic text-dool-inkFaded">
                No formal case rulings have been sealed yet. Open the Investigations desk to log evidence and issue your first verdict.
              </div>
            ) : (
              subject.caseDecisions.map((dec) => (
                <div
                  key={dec.id}
                  className="p-4 rounded-sm bg-dool-ink/[0.05] border border-dool-ink/20 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-dool-burgundy">
                      {dec.case.code}: {dec.case.title}
                    </span>
                    <StatusBadge status={dec.worldImpactTag} />
                  </div>
                  <div className="font-serif text-lg font-semibold text-dool-ink">
                    Ruling: {dec.choiceLabel}
                  </div>
                  <p className="text-sm text-dool-inkFaded">
                    {dec.consequenceSummary}
                  </p>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "observations" && (
          <div className="mt-7 space-y-6">
            <div className="p-4 rounded-sm bg-dool-burgundy/10 border-l-4 border-dool-burgundy space-y-2">
              <div className="font-typewriter text-xs text-dool-burgundy uppercase">
                ANNEX R19 DEPARTMENT OBSERVATION
              </div>
              <p className="font-serif text-base text-dool-ink">
                {subject.departmentNote}
              </p>
              <div className="text-xs font-mono text-dool-inkFaded">
                ORIGINAL FILING CLERK:{" "}
                <RedactedText
                  text="ELENA KESTREL: ARCHIVE SEAL #009 (1974)"
                  revealable
                  onPaper
                />
              </div>
            </div>

            <div>
              <h3 className="font-mono text-xs tracking-[0.2em] uppercase text-dool-inkFaded mb-2">
                Watson&apos;s Personal Memory Ledger ({watsonFacts.length})
              </h3>
              <ul className="space-y-2">
                {watsonFacts.map((fact, idx) => (
                  <li
                    key={idx}
                    className="p-3 rounded-sm bg-dool-ink/[0.045] border border-dool-ink/15 font-typewriter text-xs text-dool-ink"
                  >
                    • {fact}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-mono text-xs tracking-[0.2em] uppercase text-dool-inkFaded mb-2">
                Personal Discoveries ({discoveries.length})
              </h3>
              <div className="grid sm:grid-cols-2 gap-3">
                {discoveries.map((d) => (
                  <div
                    key={d.id}
                    className="p-3 rounded-sm bg-dool-ink/[0.045] border border-dool-ink/15"
                  >
                    <div className="font-mono text-[10px] text-dool-burgundy">
                      {d.realityCode || "ARCHIVE"}
                    </div>
                    <div className="font-serif text-base font-semibold text-dool-ink">
                      {d.title}
                    </div>
                    <p className="text-xs text-dool-inkFaded mt-0.5">
                      {d.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
