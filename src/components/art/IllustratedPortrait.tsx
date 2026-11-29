"use client";

import React from "react";

export type PortraitVariant =
  | "subject"
  | "alt-0"
  | "alt-1"
  | "alt-2"
  | "alt-3"
  | "alt-4"
  | "chimera"
  | "uncle-u99"
  | "witness-0"
  | "witness-1"
  | "witness-2"
  | "witness-3";

interface IllustratedPortraitProps {
  variant: PortraitVariant;
  name?: string;
  realityCode?: string;
  className?: string;
}

interface PaletteConfig {
  bgTop: string;
  bgBottom: string;
  halo: string;
  skin: string;
  skinShadow: string;
  hair: string;
  coat: string;
  accent: string;
  prop:
    | "goggles"
    | "laurel"
    | "collar"
    | "hood"
    | "frost"
    | "glasses"
    | "lantern"
    | "dossier"
    | "chimera"
    | "monocle";
  hairStyle: "wavy" | "curly" | "short" | "sleek" | "hooded" | "bun";
}

const CONFIGS: Record<PortraitVariant, PaletteConfig> = {
  subject: {
    bgTop: "#2f2238",
    bgBottom: "#5c3923",
    halo: "#ffd88a",
    skin: "#d89b72",
    skinShadow: "#a96e4b",
    hair: "#2a1b14",
    coat: "#533522",
    accent: "#d99f4a",
    prop: "dossier",
    hairStyle: "wavy",
  },
  "alt-0": {
    bgTop: "#1f3042",
    bgBottom: "#6b4324",
    halo: "#ffcf73",
    skin: "#d99d73",
    skinShadow: "#a46a46",
    hair: "#362014",
    coat: "#664026",
    accent: "#f4b956",
    prop: "goggles",
    hairStyle: "short",
  },
  "alt-1": {
    bgTop: "#492942",
    bgBottom: "#c47c46",
    halo: "#ffe9a8",
    skin: "#e1a880",
    skinShadow: "#b27651",
    hair: "#4d231b",
    coat: "#7b2d3b",
    accent: "#ffd578",
    prop: "laurel",
    hairStyle: "curly",
  },
  "alt-2": {
    bgTop: "#102833",
    bgBottom: "#2a4e57",
    halo: "#7fe7ff",
    skin: "#cca083",
    skinShadow: "#966d54",
    hair: "#1d1a1f",
    coat: "#263640",
    accent: "#5bd2e6",
    prop: "collar",
    hairStyle: "wavy",
  },
  "alt-3": {
    bgTop: "#1f1229",
    bgBottom: "#4c1b30",
    halo: "#f281b5",
    skin: "#c79475",
    skinShadow: "#8d5e45",
    hair: "#19131d",
    coat: "#2b1d33",
    accent: "#d65d8f",
    prop: "hood",
    hairStyle: "hooded",
  },
  "alt-4": {
    bgTop: "#091826",
    bgBottom: "#1d3f59",
    halo: "#91f2ff",
    skin: "#b8d0de",
    skinShadow: "#6d92a8",
    hair: "#102333",
    coat: "#162d40",
    accent: "#7cecff",
    prop: "frost",
    hairStyle: "sleek",
  },
  chimera: {
    bgTop: "#2c0838",
    bgBottom: "#093040",
    halo: "#ff66e6",
    skin: "#d8a4bd",
    skinShadow: "#6d3b66",
    hair: "#170b21",
    coat: "#3b1445",
    accent: "#59f7ff",
    prop: "chimera",
    hairStyle: "curly",
  },
  "uncle-u99": {
    bgTop: "#13291b",
    bgBottom: "#4a2e14",
    halo: "#96ff7a",
    skin: "#e0ab82",
    skinShadow: "#a66d48",
    hair: "#d9d4c7",
    coat: "#425232",
    accent: "#ffd15c",
    prop: "monocle",
    hairStyle: "short",
  },
  "witness-0": {
    bgTop: "#361e26",
    bgBottom: "#7a4929",
    halo: "#ffcf82",
    skin: "#b3734f",
    skinShadow: "#7f492c",
    hair: "#231410",
    coat: "#5e2932",
    accent: "#e8b364",
    prop: "glasses",
    hairStyle: "bun",
  },
  "witness-1": {
    bgTop: "#1a2538",
    bgBottom: "#473726",
    halo: "#f5c470",
    skin: "#deb090",
    skinShadow: "#aa7c5e",
    hair: "#4c4846",
    coat: "#2d3540",
    accent: "#cfa054",
    prop: "collar",
    hairStyle: "short",
  },
  "witness-2": {
    bgTop: "#2b1336",
    bgBottom: "#5c2540",
    halo: "#f2a4ff",
    skin: "#d9a282",
    skinShadow: "#a16a4d",
    hair: "#251029",
    coat: "#431a3d",
    accent: "#f4c06c",
    prop: "glasses",
    hairStyle: "sleek",
  },
  "witness-3": {
    bgTop: "#0e2430",
    bgBottom: "#384c45",
    halo: "#9ef0d2",
    skin: "#c99674",
    skinShadow: "#916245",
    hair: "#6b6661",
    coat: "#243b38",
    accent: "#f6cf78",
    prop: "lantern",
    hairStyle: "wavy",
  },
};

export function IllustratedPortrait({
  variant,
  name,
  realityCode,
  className = "",
}: IllustratedPortraitProps) {
  const c = CONFIGS[variant] || CONFIGS.subject;
  const uid = `p-${variant}`;

  return (
    <div className={`relative overflow-hidden select-none ${className}`}>
      <svg
        viewBox="0 0 240 300"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full"
        aria-label={name || variant}
      >
        <defs>
          <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={c.bgTop} />
            <stop offset="100%" stopColor={c.bgBottom} />
          </linearGradient>
          <radialGradient id={`${uid}-halo`} cx="50%" cy="38%" r="55%">
            <stop offset="0%" stopColor={c.halo} stopOpacity="0.62" />
            <stop offset="55%" stopColor={c.halo} stopOpacity="0.16" />
            <stop offset="100%" stopColor={c.bgTop} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${uid}-skin`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={c.skin} />
            <stop offset="100%" stopColor={c.skinShadow} />
          </linearGradient>
          <linearGradient id={`${uid}-coat`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={c.coat} />
            <stop offset="100%" stopColor="#140c08" />
          </linearGradient>
        </defs>

        {/* Painted Atmospheric Backdrop */}
        <rect width="240" height="300" fill={`url(#${uid}-bg)`} />
        <circle cx="120" cy="116" r="120" fill={`url(#${uid}-halo)`} />

        {/* Subtle Architectural / Cosmic Motifs behind Character */}
        <circle cx="120" cy="112" r="78" fill="none" stroke={c.accent} strokeWidth="1" opacity="0.26" />
        <circle cx="120" cy="112" r="96" fill="none" stroke={c.accent} strokeWidth="0.7" strokeDasharray="4 6" opacity="0.22" />
        {c.prop === "frost" && (
          <g stroke="#9ef2ff" strokeWidth="1.4" opacity="0.45">
            <line x1="20" y1="30" x2="72" y2="82" />
            <line x1="220" y1="44" x2="164" y2="96" />
            <line x1="34" y1="220" x2="88" y2="174" />
          </g>
        )}

        {/* Back Hair Layer */}
        {c.hairStyle === "curly" && (
          <ellipse cx="120" cy="116" rx="58" ry="62" fill={c.hair} />
        )}
        {c.hairStyle === "bun" && (
          <>
            <circle cx="120" cy="54" r="24" fill={c.hair} />
            <ellipse cx="120" cy="112" rx="48" ry="50" fill={c.hair} />
          </>
        )}
        {c.hairStyle === "sleek" && (
          <path d="M74,104 C70,152 72,196 84,218 L156,218 C168,196 170,152 166,104 Z" fill={c.hair} />
        )}
        {c.hairStyle === "hooded" && (
          <path
            d="M44,230 C44,116 68,50 120,46 C172,50 196,116 196,230 Z"
            fill={c.coat}
            stroke={c.accent}
            strokeWidth="2"
            strokeOpacity="0.45"
          />
        )}

        {/* Shoulders & Victorian-Steampunk Coat */}
        <path
          d="M24,300 C28,228 62,194 120,194 C178,194 212,228 216,300 Z"
          fill={`url(#${uid}-coat)`}
          stroke="#1a0f09"
          strokeWidth="2"
        />
        {/* Shirt & Lapels */}
        <path d="M96,198 L120,254 L144,198 Z" fill="#efe1c6" opacity="0.92" />
        <path d="M84,196 L108,242 L94,254 L66,212 Z" fill={c.accent} opacity="0.28" />
        <path d="M156,196 L132,242 L146,254 L174,212 Z" fill={c.accent} opacity="0.28" />
        <path d="M115,212 L125,212 L128,256 L120,266 L112,256 Z" fill={c.accent} opacity="0.85" />

        {/* Upturned Detective Collar */}
        {c.prop === "collar" && (
          <>
            <path d="M70,214 L84,174 L106,198 Z" fill={c.coat} stroke={c.accent} strokeWidth="1.4" />
            <path d="M170,214 L156,174 L134,198 Z" fill={c.coat} stroke={c.accent} strokeWidth="1.4" />
          </>
        )}

        {/* Neck */}
        <rect x="103" y="162" width="34" height="44" rx="14" fill={c.skinShadow} />

        {/* Ears */}
        <ellipse cx="78" cy="126" rx="8" ry="13" fill={c.skinShadow} />
        <ellipse cx="162" cy="126" rx="8" ry="13" fill={c.skinShadow} />

        {/* Head / Face (Warm Pixar-inspired sculpted planes) */}
        <path
          d="M80,104 C80,72 100,60 120,60 C140,60 160,72 160,104 C160,144 142,172 120,174 C98,172 80,144 80,104 Z"
          fill={`url(#${uid}-skin)`}
        />

        {/* Warm Rim Light along left cheek */}
        <path
          d="M83,104 C83,84 94,70 112,64"
          fill="none"
          stroke={c.halo}
          strokeWidth="3.2"
          strokeLinecap="round"
          opacity="0.55"
        />

        {/* Expressive Eyes */}
        <g>
          {/* Left Eye */}
          <ellipse cx="102" cy="116" rx="9" ry="6.5" fill="#fffaf2" />
          <circle cx="103" cy="116" r="4.6" fill={c.prop === "frost" ? "#56d6f0" : "#3b2314"} />
          <circle cx="103.5" cy="116" r="2.2" fill="#0d0805" />
          <circle cx="100.8" cy="114" r="1.6" fill="#ffffff" />
          {/* Right Eye */}
          <ellipse cx="138" cy="116" rx="9" ry="6.5" fill="#fffaf2" />
          <circle cx="137" cy="116" r="4.6" fill={c.prop === "frost" ? "#56d6f0" : "#3b2314"} />
          <circle cx="136.5" cy="116" r="2.2" fill="#0d0805" />
          <circle cx="134.8" cy="114" r="1.6" fill="#ffffff" />
        </g>

        {/* Expressive Eyebrows */}
        <path d="M90,104 Q102,99 113,104" fill="none" stroke={c.hair} strokeWidth="3.5" strokeLinecap="round" />
        <path d="M127,104 Q138,99 150,104" fill="none" stroke={c.hair} strokeWidth="3.5" strokeLinecap="round" />

        {/* Nose & Expressive Smile/Expression */}
        <path d="M120,118 L117,135 Q120,138 124,135" fill="none" stroke={c.skinShadow} strokeWidth="2.4" strokeLinecap="round" />
        {c.prop === "frost" || c.prop === "hood" ? (
          <path d="M108,150 Q120,147 132,150" fill="none" stroke="#6c3a2c" strokeWidth="2.6" strokeLinecap="round" />
        ) : (
          <path d="M106,147 Q120,157 134,147" fill="none" stroke="#6c3a2c" strokeWidth="2.8" strokeLinecap="round" />
        )}

        {/* Front Hair Styling */}
        {c.hairStyle !== "hooded" && (
          <path
            d={
              c.hairStyle === "curly"
                ? "M74,108 C72,64 102,48 124,52 C154,54 168,72 166,108 C154,84 134,76 112,80 C94,84 82,94 74,108 Z"
                : c.hairStyle === "short"
                  ? "M78,104 C76,62 98,48 120,48 C144,48 164,64 162,104 C150,82 134,74 114,76 C96,78 86,88 78,104 Z"
                  : "M76,108 C74,64 96,50 122,50 C148,50 166,68 164,108 C152,86 138,76 120,76 C100,76 86,88 76,108 Z"
            }
            fill={c.hair}
          />
        )}

        {/* Signature Archetype Props */}
        {c.prop === "goggles" && (
          <g transform="translate(0, -14)">
            <rect x="78" y="84" width="84" height="8" rx="3" fill="#4f2d14" />
            <circle cx="100" cy="88" r="14" fill="#2c4e5e" stroke="#f0be65" strokeWidth="4" />
            <circle cx="140" cy="88" r="14" fill="#2c4e5e" stroke="#f0be65" strokeWidth="4" />
            <circle cx="96" cy="84" r="4" fill="#9cf3ff" opacity="0.65" />
            <circle cx="136" cy="84" r="4" fill="#9cf3ff" opacity="0.65" />
          </g>
        )}

        {c.prop === "glasses" && (
          <g fill="none" stroke="#f0be65" strokeWidth="2.5">
            <circle cx="102" cy="116" r="13" />
            <circle cx="138" cy="116" r="13" />
            <line x1="115" y1="116" x2="125" y2="116" />
          </g>
        )}

        {c.prop === "laurel" && (
          <g stroke="#ffd875" strokeWidth="2.2" fill="none" opacity="0.9">
            <path d="M74,82 Q92,62 116,62" />
            <path d="M166,82 Q148,62 124,62" />
            <circle cx="120" cy="60" r="4" fill="#ffd875" />
          </g>
        )}

        {c.prop === "lantern" && (
          <g transform="translate(174, 206)">
            <rect x="0" y="10" width="28" height="36" rx="5" fill="#26190f" stroke="#e4b056" strokeWidth="2.5" />
            <ellipse cx="14" cy="28" rx="8" ry="12" fill="#ffe082" opacity="0.9" />
            <path d="M6,10 Q14,-2 22,10" fill="none" stroke="#e4b056" strokeWidth="2.2" />
          </g>
        )}

        {c.prop === "frost" && (
          <g opacity="0.55">
            <path d="M84,126 L156,126 L152,150 Q120,166 88,150 Z" fill="#0d2233" stroke="#7cecff" strokeWidth="1.5" />
          </g>
        )}

        {c.prop === "chimera" && (
          <g>
            {/* Fractured RGB Split Seam Down the Center of the Chimera's Face */}
            <path
              d="M120,38 L116,96 L125,132 L114,174 L123,235 L118,300"
              fill="none"
              stroke="#59f7ff"
              strokeWidth="2.6"
              opacity="0.9"
            />
            <path
              d="M123,38 L119,96 L128,132 L117,174 L126,235 L121,300"
              fill="none"
              stroke="#ff4ce2"
              strokeWidth="2"
              opacity="0.85"
            />
            {/* Horizontal Reality Glitch Scanlines */}
            <rect x="0" y="74" width="240" height="3" fill="#59f7ff" opacity="0.28" />
            <rect x="28" y="138" width="184" height="4" fill="#ff4ce2" opacity="0.32" />
            <rect x="0" y="218" width="240" height="2.5" fill="#59f7ff" opacity="0.25" />
            {/* Heterochromia glowing eyes */}
            <circle cx="103" cy="116" r="4.8" fill="#59f7ff" opacity="0.92" />
            <circle cx="137" cy="116" r="4.8" fill="#ff4ce2" opacity="0.92" />
          </g>
        )}

        {c.prop === "monocle" && (
          <g>
            {/* Anomaly U-99 ("Uncle Barnaby") Wild Silver Side Tufts + Brass Monocle + Crooked Bow Tie */}
            <path d="M68,94 Q54,84 64,74 Q58,64 74,76" fill="#dfd9cb" />
            <path d="M172,94 Q186,84 176,74 Q182,64 166,76" fill="#dfd9cb" />
            {/* Magnificent crooked mustache */}
            <path
              d="M95,142 Q108,134 120,141 Q132,134 146,143 Q132,151 120,145 Q108,151 95,142 Z"
              fill="#e3ded2"
            />
            {/* Oversized Glowing Brass Monocle + Chain */}
            <circle
              cx="138"
              cy="116"
              r="16"
              fill="rgba(150,255,122,0.16)"
              stroke="#ffd15c"
              strokeWidth="3.2"
            />
            <path
              d="M154,119 Q168,148 162,196"
              fill="none"
              stroke="#ffd15c"
              strokeWidth="1.8"
              strokeDasharray="3 2"
            />
            {/* Crooked Burgundy Bow Tie */}
            <g transform="translate(120, 198) rotate(-7)">
              <polygon points="-24,-10 0,0 -24,10" fill="#a82626" stroke="#f7cf78" strokeWidth="1.2" />
              <polygon points="24,-10 0,0 24,10" fill="#a82626" stroke="#f7cf78" strokeWidth="1.2" />
              <circle cx="0" cy="0" r="4.5" fill="#d9973e" />
            </g>
          </g>
        )}

        {/* Subtle Film Vignette & Reality Tag */}
        <rect width="240" height="300" fill="none" stroke="rgba(244,205,134,0.28)" strokeWidth="4" />
        {realityCode && (
          <g transform="translate(12, 12)">
            <rect width="46" height="20" rx="4" fill="rgba(18,11,7,0.78)" stroke={c.accent} strokeWidth="1" />
            <text x="23" y="14" textAnchor="middle" fill={c.halo} fontSize="11" fontFamily="monospace" fontWeight="bold">
              {realityCode}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
