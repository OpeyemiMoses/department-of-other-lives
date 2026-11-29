"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, RefreshCw, Send, ShieldCheck } from "lucide-react";
import { RealityBleedBanner } from "@/components/art/RealityVistaArt";
import { doolAudio } from "@/lib/audio";

interface ContributionItem {
  id: string;
  subjectCode: string;
  isMine: boolean;
  realityCode: string;
  evidenceCode: string;
  findingSummary: string;
  verified: boolean;
  verifiedBy: string;
  createdAt: string;
}

interface GlobalIncidentItem {
  id: string;
  code: string;
  title: string;
  summary: string;
  status: string;
  severity: string;
  affectedRealities: string[];
  timeline: Array<{ cycle: string; title: string; detail: string }>;
  progress: number;
  targetContributions: number;
  contributions: ContributionItem[];
}

interface ChaosWireItem {
  id: string;
  realityCode: string | null;
  eventType: string;
  title: string;
  summary: string;
  createdAt: string;
}

interface GlobalIncidentsViewProps {
  onWatsonProactive: (opts: {
    eventType: "GLOBAL_INCIDENT_UPDATE";
    eventDetail: string;
    realityCode?: string;
  }) => void;
}

export function GlobalIncidentsView({
  onWatsonProactive,
}: GlobalIncidentsViewProps) {
  const [incidents, setIncidents] = useState<GlobalIncidentItem[]>([]);
  const [chaosWire, setChaosWire] = useState<ChaosWireItem[]>([]);
  const [selectedCode, setSelectedCode] = useState<string>("INC-002");
  const [realityCode, setRealityCode] = useState("R08");
  const [evidenceCode, setEvidenceCode] = useState("ANOM-R08-A");
  const [findingSummary, setFindingSummary] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [loading, setLoading] = useState(true);

  const loadIncidents = async () => {
    const res = await fetch("/api/global-incidents", { cache: "no-store" });
    const data = await res.json();
    if (data.incidents) setIncidents(data.incidents);
    if (Array.isArray(data.chaosWire)) setChaosWire(data.chaosWire);
    setLoading(false);
  };

  useEffect(() => {
    loadIncidents();
  }, []);

  const activeIncident =
    incidents.find((i) => i.code === selectedCode) ?? incidents[0] ?? null;

  useEffect(() => {
    if (activeIncident && activeIncident.affectedRealities.length > 0) {
      setRealityCode(activeIncident.affectedRealities[0]);
      setEvidenceCode(
        `FIELD-${activeIncident.code}-${activeIncident.affectedRealities[0]}`
      );
    }
  }, [selectedCode, activeIncident?.code]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeIncident) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/global-incidents/${activeIncident.code}/contribute`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            realityCode,
            evidenceCode: evidenceCode.trim(),
            findingSummary: findingSummary.trim(),
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", text: data.error || "Submission rejected." });
        return;
      }

      doolAudio.playStampThud();
      setFindingSummary("");
      setFeedback({
        type: "ok",
        text: "Verified by Continuity Checker & published to the shared timeline for all subjects.",
      });
      await loadIncidents();
      onWatsonProactive({
        eventType: "GLOBAL_INCIDENT_UPDATE",
        eventDetail: `Verified contribution logged to ${activeIncident.code} from ${realityCode}.`,
        realityCode,
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-12 text-center font-serif text-xl text-[#f4cf89]">
        Loading Global Incidents Shared Timeline...
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-24">
      {/* Header matching Image 1 Row 3 Col 4 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="rounded-xl bg-gradient-to-b from-[#492c1b] to-[#26160d] border-2 border-[#d4a259] px-5 py-2.5 shadow-lg">
          <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-[0.14em] text-[#fce4b4] uppercase">
            GLOBAL INCIDENTS
          </h1>
          <div className="font-mono text-[10px] tracking-[0.22em] text-[#e0b878] uppercase">
            SHARED REALITY DEVELOPMENTS
          </div>
        </div>

        <button
          type="button"
          onClick={() => loadIncidents()}
          className="gold-bevel-btn inline-flex items-center gap-2 px-4 py-2 rounded font-serif text-sm font-bold"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Timeline
        </button>
      </div>

      {/* LIVE CROSS-PLAYER ANONYMIZED MULTIVERSE CHAOS WIRE */}
      <div className="rounded-[2px] bg-[#1b110c]/95 border border-[#b8925a]/45 p-5 space-y-3 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#b8925a]/25 pb-2.5">
          <div>
            <div className="font-mono text-[10px] tracking-[0.2em] uppercase text-[#e0b878]">
              Live Cross-Subject Multiverse Chaos Wire · Anonymized
            </div>
            <h2 className="font-serif text-lg font-bold text-[#fff2d6]">
              Recent Timeline Crimes &amp; Internal Affairs Verdicts Across All Subjects
            </h2>
          </div>
          <span className="font-mono text-[10px] uppercase px-2 py-0.5 border border-[#b8925a]/40 bg-[#2a190f] text-[#e6c58b]">
            {chaosWire.length} Dispatches
          </span>
        </div>

        {chaosWire.length === 0 ? (
          <p className="text-xs font-serif italic text-[#bda78a]">
            The wire is quiet for the moment. Whenever any subject steals a life, erases a counterpart, or faces the Internal Affairs Tribunal, an anonymized bulletin appears here.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-56 overflow-y-auto pr-1">
            {chaosWire.map((item) => (
              <div
                key={item.id}
                className="p-3 rounded-[2px] bg-[#24160f] border border-[#9e7441]/35 space-y-1"
              >
                <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase">
                  <span className="text-[#e3a36d] font-bold">
                    {item.realityCode || "MULTIVERSE"}
                  </span>
                  <span className="text-[#9e8669]">
                    {item.eventType.replace(/^CHAOS_/, "").replace(/_/g, " ")}
                  </span>
                </div>
                <div className="font-serif text-sm font-bold text-[#f7ebd4] leading-snug">
                  {item.title}
                </div>
                <p className="text-xs text-[#cbb599] leading-relaxed">
                  {item.summary}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Incident Selector Tabs */}
      <div className="grid sm:grid-cols-3 gap-3">
        {incidents.map((inc) => (
          <button
            key={inc.id}
            type="button"
            onClick={() => setSelectedCode(inc.code)}
            className={`text-left p-4 rounded-xl transition-all ${
              activeIncident?.code === inc.code
                ? "leather-nav-tab-active"
                : "leather-nav-tab"
            }`}
          >
            <div className="flex items-center justify-between font-mono text-[11px] text-[#f5cf8d]">
              <span>{inc.code}</span>
              <span>{inc.progress}%</span>
            </div>
            <div className="mt-1 font-serif text-lg font-bold text-[#fff4de]">
              {inc.title}
            </div>
            <div className="mt-2 h-1.5 rounded-full bg-black/50 overflow-hidden">
              <div
                className="h-full bg-[#f2c472]"
                style={{ width: `${inc.progress}%` }}
              />
            </div>
          </button>
        ))}
      </div>

      {activeIncident && (
        <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] gap-6 items-start">
          {/* EXACT IMAGE 1 ROW 3 COL 4 PARCHMENT TIMELINE FOLIO */}
          <div className="parchment-clipboard rounded-xl overflow-hidden">
            <div className="p-5 flex items-start gap-3.5 border-b border-[#7a5430]/35">
              <span className="h-11 w-11 rounded-full bg-[#b92926] text-white flex items-center justify-center shrink-0 shadow-md">
                <AlertTriangle className="h-6 w-6" />
              </span>
              <div>
                <h2 className="font-serif text-2xl font-bold text-[#22160d]">
                  {activeIncident.title}
                </h2>
                <p className="text-xs sm:text-sm text-[#4f3621] mt-0.5">
                  {activeIncident.summary}
                </p>
              </div>
            </div>

            {/* Panoramic Reality Bleed Rift Art */}
            <div className="px-5 pt-4">
              <div className="rounded-md overflow-hidden border-2 border-[#7a5430]/60 shadow-inner">
                <RealityBleedBanner className="w-full h-36" />
              </div>
            </div>

            {/* Vertical Dotted Golden-Node Timeline (Exact Image 1 Row 3 Col 4!) */}
            <div className="p-5 space-y-3">
              <div className="font-mono text-[10px] font-bold tracking-widest uppercase text-dool-burgundy">
                CANONICAL TIMELINE &amp; VERIFIED SUBJECT FILINGS ({activeIncident.contributions.length})
              </div>

              <div className="relative pl-5 border-l-2 border-dashed border-[#a87534] space-y-3">
                {activeIncident.contributions.map((c) => (
                  <div key={c.id} className="relative">
                    <span className="absolute -left-[27px] top-1 h-3.5 w-3.5 rounded-full bg-[#e3a845] border-2 border-[#5c3614] shadow" />
                    <div className="font-mono text-[10px] font-bold text-dool-burgundy">
                      {c.subjectCode} {c.isMine ? "(YOU)" : "(OTHER SUBJECT)"} •{" "}
                      {c.realityCode} // {c.evidenceCode}
                    </div>
                    <p className="text-xs text-[#22160d] mt-0.5">
                      {c.findingSummary}
                    </p>
                  </div>
                ))}

                {activeIncident.timeline.map((t, idx) => (
                  <div key={idx} className="relative">
                    <span className="absolute -left-[27px] top-1 h-3.5 w-3.5 rounded-full bg-[#8f6327] border-2 border-[#ecdcc0]" />
                    <div className="font-mono text-[10px] font-bold text-[#5e4128]">
                      {t.cycle}: {t.title}
                    </div>
                    <p className="text-xs text-[#4f3621] mt-0.5">{t.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Form: Submit Corroborated Shared Evidence */}
          <form
            onSubmit={handleSubmit}
            className="wood-panel rounded-xl p-6 space-y-4"
          >
            <div>
              <div className="font-mono text-[10px] tracking-[0.22em] text-[#f2c472] uppercase flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4" />
                CONTINUITY CHECKER VERIFICATION
              </div>
              <h3 className="mt-1 font-serif text-2xl font-bold text-[#fff4de]">
                Contribute Verified Evidence
              </h3>
              <p className="mt-1 text-xs text-[#cbb089]">
                Your private dossier stays isolated. Only your Subject Code and sanitized field observation are shared globally.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-mono text-[10px] uppercase text-[#dfba7d] mb-1">
                  Reality
                </label>
                <select
                  value={realityCode}
                  onChange={(e) => setRealityCode(e.target.value)}
                  className="w-full rounded bg-[#140d09] border border-[#b58443]/60 px-3 py-2 text-xs font-mono text-[#fff4de]"
                >
                  {activeIncident.affectedRealities.map((rc) => (
                    <option key={rc} value={rc}>
                      {rc}
                    </option>
                  ))}
                  <option value="R01">R01</option>
                  <option value="R03">R03</option>
                  <option value="R19">R19</option>
                </select>
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase text-[#dfba7d] mb-1">
                  Evidence Code
                </label>
                <input
                  type="text"
                  required
                  value={evidenceCode}
                  onChange={(e) => setEvidenceCode(e.target.value)}
                  className="w-full rounded bg-[#140d09] border border-[#b58443]/60 px-3 py-2 text-xs font-mono text-[#fff4de]"
                />
              </div>
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase text-[#dfba7d] mb-1">
                Corroborated Finding
              </label>
              <textarea
                rows={4}
                required
                minLength={10}
                value={findingSummary}
                onChange={(e) => setFindingSummary(e.target.value)}
                placeholder="Describe the anomaly or evidence you observed..."
                className="w-full rounded bg-[#140d09] border border-[#b58443]/60 px-3 py-2.5 text-sm text-[#fff4de] resize-none"
              />
            </div>

            {feedback && (
              <div
                className={`p-3 rounded text-xs font-mono ${
                  feedback.type === "ok"
                    ? "bg-emerald-950/70 border border-emerald-500/60 text-emerald-200"
                    : "bg-[#5a1c1a] border border-[#df6d69] text-[#ffe0de]"
                }`}
              >
                {feedback.text}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full gold-bevel-btn inline-flex items-center justify-center gap-2 py-2.5 rounded font-serif text-base font-bold disabled:opacity-45"
            >
              <Send className="h-4 w-4" />
              {submitting ? "Verifying..." : "Publish Verified Filing"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
