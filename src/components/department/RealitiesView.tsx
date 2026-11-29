"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Compass,
  KeyRound,
  Lock,
  Radio,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { RealityVistaArt } from "@/components/art/RealityVistaArt";
import { useSceneTransition } from "@/components/motion/SceneTransitionEngine";
import { doolAudio } from "@/lib/audio";

export interface RealityItem {
  id: string;
  code: string;
  name: string;
  tagline: string;
  description?: string;
  overview?: string;
  rules?: string[];
  population?: string;
  history?: string;
  atmosphereTheme?: string;
  atmosphere?: string;
  lightingMood?: string;
  palettePrimary?: string;
  paletteAccent?: string;
  effectiveAccess?: string;
  accessStatus?: string;
  accessState?: string;
  restrictionReason?: string | null;
  globalState?: string;
  knownAnomalies?: Array<{
    id?: string;
    code?: string;
    title: string;
    detail: string;
  }>;
  anomalies?: Array<{
    id?: string;
    code?: string;
    title: string;
    detail: string;
  }>;
  visited?: boolean;
  connectedRealities?: Array<{
    code: string;
    name: string;
    connectionType?: string;
    linkType?: string;
    stability?: number;
  }>;
  connections?: Array<{
    code: string;
    name: string;
    connectionType?: string;
    linkType?: string;
    stability?: number;
  }>;
}

function getRealityAccess(r: RealityItem): string {
  return r.effectiveAccess || r.accessStatus || r.accessState || "ACCESSIBLE";
}

function isRealityLocked(r: RealityItem): boolean {
  const status = getRealityAccess(r).toUpperCase();
  return status === "LOCKED" || status === "RESTRICTED" || status === "CLASSIFIED";
}

function getRealityAnomalies(r: RealityItem) {
  const list = r.knownAnomalies ?? r.anomalies;
  return Array.isArray(list) ? list : [];
}

function getRealityConnections(r: RealityItem) {
  const list = r.connectedRealities ?? r.connections;
  return Array.isArray(list) ? list : [];
}

interface RealitiesViewProps {
  initialPortalCode?: string | null;
  onClearInitialPortal?: () => void;
  onAwardShard?: (sourceId: string, label: string) => void;
  onWatsonProactive: (opts: {
    eventType: "ENTER_REALITY" | "INSPECT_EVIDENCE";
    eventDetail: string;
    realityCode?: string;
  }) => void;
}

type DetailTab = "overview" | "rules" | "population" | "history" | "anomalies" | "connections";

interface RiftHotspot {
  id: string;
  x: number; // %
  y: number; // %
  label: string;
  finding: string;
  freq: string;
}

function getHotspotsForReality(r: RealityItem): RiftHotspot[] {
  const num = parseInt((r.code || "R01").replace("R", ""), 10) || 1;
  const anom = getRealityAnomalies(r);
  return [
    {
      id: anom[0]?.id || anom[0]?.code || `${r.code}-rift-1`,
      x: 20 + ((num * 13) % 24),
      y: 28 + ((num * 17) % 34),
      label: anom[0]?.title || `Temporal Resonance Echo (${r.code})`,
      finding:
        anom[0]?.detail ||
        `Intercepted a faint whisper from an alternate version of you near the skyline of ${r.name}.`,
      freq: `${118 + num * 4}.4 Hz`,
    },
    {
      id: anom[1]?.id || anom[1]?.code || `${r.code}-rift-2`,
      x: 52 + ((num * 19) % 24),
      y: 22 + ((num * 11) % 32),
      label: anom[1]?.title || `Hidden Department Watermark`,
      finding:
        anom[1]?.detail ||
        `Stamped in burgundy Annex R19 ink beneath the atmosphere of ${r.code}: "SUBJECT MONITORED PRIOR TO INTAKE."`,
      freq: `${144 + num * 3}.0 Hz`,
    },
    {
      id: `${r.code}-rift-3`,
      x: 34 + ((num * 23) % 38),
      y: 62 + ((num * 7) % 20),
      label: `Fractured Brass Key Signature`,
      finding: `A glowing brass keyhole harmonic pulses at the boundary of ${r.name} — matching the 5 locks on the Annex R19 Vault Door!`,
      freq: `${192 + num * 2}.8 Hz`,
    },
  ];
}

export function RealitiesView({
  initialPortalCode,
  onClearInitialPortal,
  onAwardShard,
  onWatsonProactive,
}: RealitiesViewProps) {
  const { triggerTransition } = useSceneTransition();
  const [realities, setRealities] = useState<RealityItem[]>([]);
  const [selectedCode, setSelectedCode] = useState<string>("R01");
  const [insideReality, setInsideReality] = useState<RealityItem | null>(null);
  const [detailTab, setDetailTab] = useState<DetailTab>("overview");
  const [loading, setLoading] = useState(true);
  const [foundRifts, setFoundRifts] = useState<Record<string, string[]>>({});
  const [lastScanResult, setLastScanResult] = useState<RiftHotspot | null>(null);
  const [cursorPct, setCursorPct] = useState<{ x: number; y: number } | null>(null);
  const [signalStrength, setSignalStrength] = useState(12);
  const stageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    fetch("/api/realities")
      .then((r) => r.json())
      .then((d) => {
        if (d.realities) setRealities(d.realities);
      })
      .finally(() => setLoading(false));
  }, []);

  const enterReality = (r: RealityItem) => {
    if (isRealityLocked(r)) {
      doolAudio.playPageTurn();
      onWatsonProactive({
        eventType: "ENTER_REALITY",
        eventDetail: `Attempted to open sealed portal ${r.code} (${r.name}) — ${r.restrictionReason || "unlock the Brass Vault in Classified Archives first!"}`,
        realityCode: r.code,
      });
      return;
    }

    triggerTransition(
      {
        kind: "portal-travel",
        code: r.code,
        title: `Entering ${r.code} — ${r.name}`,
        subtitle: "Stepping through the Dimensional Archway...",
        accent: r.paletteAccent,
      },
      async () => {
        setInsideReality(r);
        setSelectedCode(r.code);
        setDetailTab("overview");
        setLastScanResult(null);

        const res = await fetch(`/api/realities/${r.code}/enter`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        });
        if (res.ok) {
          setRealities((prev) =>
            prev.map((item) =>
              item.code === r.code ? { ...item, visited: true } : item
            )
          );
          onWatsonProactive({
            eventType: "ENTER_REALITY",
            eventDetail: `Stepped into ${r.code} (${r.name}) — 3 hidden dimensional rifts detected on the scanner!`,
            realityCode: r.code,
          });
        }
      }
    );
  };

  useEffect(() => {
    if (!initialPortalCode || realities.length === 0) return;
    const match = realities.find((r) => r.code === initialPortalCode);
    if (match) {
      enterReality(match);
      onClearInitialPortal?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPortalCode, realities.length]);

  const handleStageMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!insideReality || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setCursorPct({ x, y });

    const hotspots = getHotspotsForReality(insideReality);
    const already = foundRifts[insideReality.code] || [];
    const remaining = hotspots.filter((h) => !already.includes(h.id));
    if (remaining.length === 0) {
      setSignalStrength(100);
      return;
    }
    let minDist = 100;
    for (const h of remaining) {
      const dist = Math.hypot(h.x - x, h.y - y);
      if (dist < minDist) minDist = dist;
    }
    const strength = Math.max(8, Math.min(100, Math.round(100 - minDist * 2.3)));
    setSignalStrength(strength);
  };

  const decodeRift = async (r: RealityItem, hotspot: RiftHotspot) => {
    const prevList = foundRifts[r.code] || [];
    if (prevList.includes(hotspot.id)) {
      setLastScanResult(hotspot);
      return;
    }

    doolAudio.playKeySnap();
    const nextList = [...prevList, hotspot.id];
    setFoundRifts((prev) => ({ ...prev, [r.code]: nextList }));
    setLastScanResult(hotspot);

    // Log discovery to PostgreSQL!
    await fetch(`/api/realities/${r.code}/enter`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scanAnomalyCode: hotspot.id,
        anomalyTitle: hotspot.label,
        anomalyDetail: hotspot.finding,
      }),
    }).catch(() => {});

    if (nextList.length === 3) {
      doolAudio.playKeyUnlock();
      onAwardShard?.(`reality-${r.code}`, `Decoded all 3 Rifts in ${r.code} (${r.name})`);
      onWatsonProactive({
        eventType: "INSPECT_EVIDENCE",
        eventDetail: `Decoded all 3 hidden rifts in ${r.code} (${r.name}) and recovered a Brass Key Shard!`,
        realityCode: r.code,
      });
    }
  };

  if (loading) {
    return (
      <div className="p-12 text-center font-serif text-xl text-[#f4cf89]">
        Aligning the Twenty-Reality Brass Portal Wheel...
      </div>
    );
  }

  /* === INSIDE REALITY — INTERACTIVE RIFT SCANNER + TABBED ARCHIVAL DOSSIER === */
  if (insideReality) {
    const hotspots = getHotspotsForReality(insideReality);
    const decodedIds = foundRifts[insideReality.code] || [];
    const worldComplete = decodedIds.length >= 3;
    const rules = Array.isArray(insideReality.rules) ? insideReality.rules : [];
    const anomalies = getRealityAnomalies(insideReality);
    const connections = getRealityConnections(insideReality);
    const descriptionText =
      insideReality.description || insideReality.overview || insideReality.tagline;
    const atmosphereText =
      insideReality.atmosphereTheme ||
      insideReality.lightingMood ||
      insideReality.atmosphere ||
      "Archival atmospheric resonance";

    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        className="space-y-4 pb-24"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setInsideReality(null)}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#2b1a10]/90 border border-[#d6a65d]/70 font-serif text-sm text-[#fce4b4] hover:border-[#ffe29e]"
          >
            <ArrowLeft className="h-4 w-4" />
            Return to Brass Portal Wheel
          </button>

          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/65 border border-[#d6a65d]/60 font-mono text-xs text-[#fce4b4]">
            <Radio className="h-3.5 w-3.5 text-[#7fe8ff] animate-pulse" />
            RIFTS DECODED: <strong className="text-[#ffe08a]">{decodedIds.length} / 3</strong>
            {worldComplete && (
              <span className="ml-1 inline-flex items-center gap-1 text-emerald-300 font-bold">
                • SHARD EARNED 🔑
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[410px_1fr] gap-5 items-stretch">
          {/* LEFT: TABBED PARCHMENT FOLIO */}
          <div className="parchment-clipboard rounded-xl p-5 flex flex-col justify-between">
            <div>
              <div className="border-b-2 border-[#7a5430]/35 pb-3">
                <div className="font-mono text-xs font-bold tracking-[0.22em] text-dool-burgundy">
                  {insideReality.code}
                </div>
                <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#22160d] uppercase tracking-wide mt-0.5">
                  {insideReality.name}
                </h1>
                <p className="font-serif italic text-xs text-[#593c23] mt-0.5">
                  {insideReality.tagline}
                </p>
              </div>

              <div className="mt-4 grid grid-cols-[120px_1fr] gap-3">
                <div className="space-y-1.5">
                  {(
                    [
                      ["overview", "Overview"],
                      ["rules", "Rules"],
                      ["population", "Population"],
                      ["history", "History"],
                      ["anomalies", "Anomalies"],
                      ["connections", "Portals"],
                    ] as Array<[DetailTab, string]>
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        doolAudio.playPageTurn();
                        setDetailTab(id);
                      }}
                      className={`w-full text-left px-2.5 py-2 rounded font-serif text-xs font-bold border transition-all ${
                        detailTab === id
                          ? "bg-[#5a351d] text-[#fff4de] border-[#c8944a] shadow"
                          : "bg-[#e3cfa8] text-[#3a2515] border-[#8e6638]/40 hover:bg-[#d8be8f]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="text-xs sm:text-sm text-[#2a1b10] leading-relaxed min-h-[210px]">
                  {detailTab === "overview" && (
                    <div className="space-y-2.5">
                      <h3 className="font-serif text-lg font-bold">Field Brief</h3>
                      <p>{descriptionText}</p>
                      <p className="font-serif italic text-xs text-[#5c3e24]">
                        Atmosphere: {atmosphereText}
                      </p>
                    </div>
                  )}
                  {detailTab === "rules" && (
                    <ul className="list-disc pl-4 space-y-2">
                      {rules.map((rule, i) => (
                        <li key={i}>{rule}</li>
                      ))}
                    </ul>
                  )}
                  {detailTab === "population" && (
                    <div className="space-y-2">
                      <h3 className="font-serif text-lg font-bold">Population</h3>
                      <p>{insideReality.population || "Unrecorded population telemetry."}</p>
                    </div>
                  )}
                  {detailTab === "history" && (
                    <div className="space-y-2">
                      <h3 className="font-serif text-lg font-bold">History</h3>
                      <p>{insideReality.history || "Historical entries partially redacted."}</p>
                    </div>
                  )}
                  {detailTab === "anomalies" && (
                    <div className="space-y-2">
                      {anomalies.length === 0 ? (
                        <p className="text-xs italic text-[#5e4128]">
                          No pre-logged anomalies — sweep the Rift Scanner on the right to uncover 3 live anomalies!
                        </p>
                      ) : (
                        anomalies.map((a, idx) => (
                          <div
                            key={a.id || a.code || idx}
                            className="p-2.5 rounded bg-[#e2cda6] border border-[#8e6638]/50"
                          >
                            <div className="font-mono text-[10px] font-bold text-dool-burgundy">
                              {a.id || a.code || `ANOM-${idx + 1}`} • {a.title}
                            </div>
                            <p className="text-xs mt-0.5">{a.detail}</p>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                  {detailTab === "connections" && (
                    <div className="space-y-2">
                      {connections.length === 0 ? (
                        <p className="text-xs italic text-[#5e4128]">
                          No direct wormhole links registered — return to the Brass Portal Wheel.
                        </p>
                      ) : (
                        connections.map((conn, idx) => {
                          const target = realities.find((x) => x.code === conn.code);
                          return (
                            <button
                              key={`${conn.code}-${idx}`}
                              type="button"
                              onClick={() => target && enterReality(target)}
                              className="w-full text-left p-2 rounded bg-[#e2cda6] hover:bg-[#d6bc8c] border border-[#8e6638]/50 flex items-center justify-between"
                            >
                              <div>
                                <div className="font-mono text-xs font-bold text-dool-burgundy">
                                  {conn.code} — {conn.name}
                                </div>
                                <div className="text-[10px] text-[#5e4128]">
                                  {conn.connectionType || conn.linkType || "Meridian"} •{" "}
                                  {conn.stability ?? 80}%
                                </div>
                              </div>
                              <span className="font-serif text-xs font-bold">Jump →</span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Decoded Signal Readout */}
            <div className="mt-4 pt-3 border-t border-[#7a5430]/35 space-y-2">
              {lastScanResult ? (
                <div className="p-3 rounded-lg bg-[#2c1a10] border border-[#d6a65d] text-[#fff4de]">
                  <div className="flex items-center justify-between font-mono text-[10px] text-[#f5cf87]">
                    <span>DECODED SIGNAL • {lastScanResult.freq}</span>
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  </div>
                  <div className="font-serif font-bold text-sm mt-0.5">
                    {lastScanResult.label}
                  </div>
                  <p className="text-xs text-[#e7d4b3] mt-1 leading-relaxed">
                    {lastScanResult.finding}
                  </p>
                </div>
              ) : (
                <div className="p-3 rounded-lg bg-[#e2cda6]/85 border border-dashed border-[#8e6638] text-xs text-[#4b321c]">
                  <strong>ACTIVE GAMEPLAY:</strong> Sweep your cursor over the painted world on the right to hunt all <strong>3 hidden dimensional rifts</strong> and earn a Brass Key Shard!
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: INTERACTIVE PLAYABLE RIFT SCANNER OVER RAZOR-SHARP WORLD VISTA! */}
          <div className="wood-panel rounded-xl overflow-hidden flex flex-col">
            {/* Live Signal Strength Radar Header */}
            <div className="px-4 py-2.5 bg-black/55 border-b border-[#b58443]/40 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-mono text-xs text-[#fce4b4]">
                <Compass className="h-4 w-4 text-[#7fe8ff]" />
                <span>AETHERIC RIFT SCANNER — MOVE CURSOR TO DETECT ANOMALIES</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] text-[#e6c387]">SIGNAL LOCK:</span>
                <div className="w-28 h-2.5 rounded-full bg-black/70 border border-[#b58443]/60 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-100 ${
                      signalStrength > 78
                        ? "bg-emerald-400 shadow-[0_0_10px_#34d399]"
                        : signalStrength > 45
                          ? "bg-[#f4c668]"
                          : "bg-[#6d4e2e]"
                    }`}
                    style={{ width: `${signalStrength}%` }}
                  />
                </div>
                <span className="font-mono text-xs font-bold text-[#ffe5a3] w-9 text-right">
                  {signalStrength}%
                </span>
              </div>
            </div>

            {/* Interactive Playable Vista Canvas */}
            <div
              ref={stageRef}
              onMouseMove={handleStageMove}
              onMouseLeave={() => {
                setCursorPct(null);
                setSignalStrength(12);
              }}
              className="relative flex-1 min-h-[420px] cursor-crosshair select-none overflow-hidden"
            >
              <RealityVistaArt
                realityCode={insideReality.code}
                className="w-full h-full min-h-[420px]"
              />

              {/* Subtle Interactive Magnifying Scanner Ring Following Cursor */}
              {cursorPct && (
                <div
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 h-24 w-24 rounded-full border-2 transition-colors duration-100"
                  style={{
                    left: `${cursorPct.x}%`,
                    top: `${cursorPct.y}%`,
                    borderColor:
                      signalStrength > 78
                        ? "#5ff7be"
                        : signalStrength > 50
                          ? "#ffd97d"
                          : "rgba(244,207,137,0.45)",
                    boxShadow:
                      signalStrength > 78
                        ? "0 0 28px rgba(95,247,190,0.65), inset 0 0 18px rgba(95,247,190,0.25)"
                        : "0 0 14px rgba(244,207,137,0.25)",
                  }}
                />
              )}

              {/* 3 Playable Hidden Dimensional Rift Hotspots */}
              {hotspots.map((h, idx) => {
                const decoded = decodedIds.includes(h.id);
                const near =
                  cursorPct && Math.hypot(h.x - cursorPct.x, h.y - cursorPct.y) < 22;

                return (
                  <motion.button
                    key={h.id}
                    type="button"
                    onClick={() => decodeRift(insideReality, h)}
                    whileHover={{ scale: 1.18 }}
                    whileTap={{ scale: 0.92 }}
                    style={{ left: `${h.x}%`, top: `${h.y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 h-14 w-14 rounded-full flex items-center justify-center transition-all ${
                      decoded
                        ? "bg-emerald-600/85 border-2 border-emerald-200 text-white shadow-[0_0_24px_rgba(52,211,153,0.85)]"
                        : near
                          ? "bg-[#7f46ff]/75 border-2 border-[#ffe294] text-[#fff6d6] shadow-[0_0_32px_rgba(255,226,148,0.95)] animate-pulse"
                          : "bg-white/10 border border-[#f5d08a]/40 text-[#ffe294]/70 hover:bg-[#7f46ff]/60"
                    }`}
                    title={decoded ? h.label : `Click to decode Dimensional Rift #${idx + 1}`}
                  >
                    {decoded ? (
                      <CheckCircle2 className="h-6 w-6" />
                    ) : (
                      <Sparkles className="h-5 w-5" />
                    )}
                    <span className="absolute -bottom-6 whitespace-nowrap px-2 py-0.5 rounded bg-black/80 border border-[#d6a65d]/50 font-mono text-[9px] text-[#ffe8b3]">
                      {decoded ? `✓ DECODED` : near ? `CLICK TO DECODE (${h.freq})` : `RIFT #${idx + 1}`}
                    </span>
                  </motion.button>
                );
              })}

              {/* World Complete Celebration Banner */}
              {worldComplete && (
                <div className="absolute bottom-4 left-4 right-4 p-3 rounded-xl bg-gradient-to-r from-[#2c190d]/95 via-[#4e2d16]/95 to-[#2c190d]/95 border-2 border-[#ffd980] flex items-center justify-between gap-3 shadow-2xl">
                  <div className="flex items-center gap-2.5">
                    <KeyRound className="h-5 w-5 text-[#ffd980]" />
                    <div className="text-xs text-[#fff4de]">
                      <strong className="font-serif text-sm block text-[#ffe59e]">
                        {insideReality.code} Fully Decoded — Brass Key Shard Secured!
                      </strong>
                      Jump to another connected reality or take your findings to the Brass Vault.
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  /* === GIANT GLOWING BRASS MULTIVERSE PORTAL WHEEL + 20-REALITY PARCHMENT INDEX === */
  const featured =
    realities.find((r) => r.code === selectedCode) ?? realities[0];
  const orbiting = realities.slice(0, 12);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-6 items-center pb-20">
      {/* LEFT: GIANT GLOWING BRASS MULTIVERSE PORTAL WHEEL (100% RAZOR-SHARP!) */}
      <div className="relative flex flex-col items-center justify-center py-4">
        <div className="relative w-[340px] h-[340px] sm:w-[500px] sm:h-[500px] flex items-center justify-center">
          <div className="pointer-events-none absolute inset-4 rounded-full border-[6px] border-[#b7853e]/70 shadow-[0_0_80px_rgba(147,98,248,0.45),inset_0_0_50px_rgba(242,196,114,0.22)]" />
          <div className="pointer-events-none absolute inset-14 rounded-full border-2 border-dashed border-[#f2c472]/50 animate-spin-slow" />

          {/* 12 Orbiting Crisp Circular Portal Windows */}
          {orbiting.map((r, i) => {
            const angle = (i / orbiting.length) * Math.PI * 2 - Math.PI / 2;
            const radiusPct = 43;
            const left = 50 + Math.cos(angle) * radiusPct;
            const top = 50 + Math.sin(angle) * radiusPct;
            const isSelected = featured?.code === r.code;
            const locked = isRealityLocked(r);
            const done = (foundRifts[r.code]?.length || 0) >= 3;

            return (
              <motion.button
                key={r.id}
                type="button"
                whileHover={{ scale: 1.2 }}
                onClick={() => setSelectedCode(r.code)}
                onDoubleClick={() => enterReality(r)}
                style={{ left: `${left}%`, top: `${top}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 h-14 w-14 sm:h-[74px] sm:w-[74px] rounded-full overflow-hidden border-[3px] transition-all shadow-[0_0_24px_rgba(0,0,0,0.85)] ${
                  isSelected
                    ? "border-[#ffe8a6] ring-4 ring-[#ffd77a]/55 z-30 scale-110"
                    : done
                      ? "border-emerald-400 z-20"
                      : "border-[#c89347]/85 hover:border-[#ffe29e] z-20"
                }`}
                title={`${r.code} — ${r.name}`}
              >
                <RealityVistaArt realityCode={r.code} className="h-full w-full" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent flex items-end justify-center pb-1">
                  <span className="font-mono text-[9px] font-bold text-[#ffe5a3]">
                    {locked ? "🔒" : done ? `✓${r.code}` : r.code}
                  </span>
                </div>
              </motion.button>
            );
          })}

          {/* Central Hero Circular Dimensional Portal */}
          {featured && (
            <motion.button
              type="button"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => enterReality(featured)}
              className="relative z-20 h-44 w-44 sm:h-64 sm:w-64 rounded-full overflow-hidden border-[6px] border-[#e7ba6a] shadow-[0_0_95px_rgba(244,197,108,0.6),inset_0_0_30px_rgba(255,244,210,0.5)] group"
            >
              <RealityVistaArt
                realityCode={featured.code}
                className="h-full w-full group-hover:scale-110 transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#190e08]/92 via-black/25 to-transparent flex flex-col items-center justify-end pb-5 px-4 text-center">
                <span className="font-serif text-2xl sm:text-3xl font-bold text-[#fff5da] drop-shadow">
                  {featured.code}
                </span>
                <span className="font-serif text-xs sm:text-base font-bold text-[#ffe09a] leading-tight">
                  {featured.name}
                </span>
                <span className="mt-2 px-3 py-1 rounded-full bg-gradient-to-b from-[#f0c06c] to-[#a87028] text-[#1e1007] font-mono text-[10px] font-bold uppercase tracking-wider shadow">
                  {isRealityLocked(featured)
                    ? "🔒 Sealed Portal"
                    : "Dive & Scan Rifts →"}
                </span>
              </div>
            </motion.button>
          )}
        </div>

        <p className="mt-2 font-mono text-[11px] text-[#e8c688] text-center">
          Click any glowing portal to focus • Click the center portal to dive in &amp; hunt 3 hidden rifts!
        </p>
      </div>

      {/* RIGHT: REALITIES — 20 DIMENSIONAL WORLDS PARCHMENT INDEX */}
      <div className="wood-panel rounded-xl p-4 flex flex-col max-h-[580px]">
        <div className="text-center border-b border-[#c89652]/40 pb-2.5 mb-2.5">
          <h1 className="font-serif text-2xl font-bold tracking-[0.14em] text-[#fce4b4] uppercase">
            REALITIES
          </h1>
          <div className="font-mono text-[10px] tracking-[0.2em] text-[#e0b878] uppercase">
            20 DIMENSIONAL WORLDS
          </div>
        </div>

        <div className="flex-1 overflow-y-auto space-y-1 pr-1">
          {realities.map((r) => {
            const active = featured?.code === r.code;
            const locked = isRealityLocked(r);
            const riftsFound = foundRifts[r.code]?.length || 0;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelectedCode(r.code)}
                onDoubleClick={() => enterReality(r)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded text-left transition-all ${
                  active
                    ? "bg-gradient-to-r from-[#f6e4be] to-[#e4ca98] text-[#22160d] font-bold shadow"
                    : "bg-[#22140d]/70 hover:bg-[#3a2316] text-[#f0dec0] border border-[#b58443]/25"
                }`}
              >
                <span className="truncate font-serif text-sm">
                  <strong className="font-mono text-xs mr-1.5">{r.code}</strong>— {r.name}
                </span>
                {locked ? (
                  <Lock className="h-3.5 w-3.5 shrink-0 opacity-70" />
                ) : riftsFound >= 3 ? (
                  <span className="font-mono text-[9px] text-emerald-500 font-bold">🔑 3/3</span>
                ) : r.visited ? (
                  <span className="font-mono text-[9px] text-amber-400">
                    {riftsFound}/3
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {featured && (
          <button
            type="button"
            onClick={() => enterReality(featured)}
            className="gold-bevel-btn mt-3 w-full py-2.5 rounded font-serif text-sm font-bold uppercase tracking-wider"
          >
            Enter {featured.code} Portal →
          </button>
        )}
      </div>
    </div>
  );
}
