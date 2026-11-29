"use client";

import React from "react";

export type PortraitVariant =
  | "subject"
  | "alt-0"
  | "alt-1"
  | "alt-2"
  | "alt-3"
  | "alt-4"
  | "alt-female"
  | "horse"
  | "cat"
  | "crow"
  | "octopus"
  | "clock"
  | "raccoons"
  | "elder"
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
  species?: "human" | "horse" | "cat" | "crow" | "octopus" | "clock" | "raccoons";
  prop:
    | "goggles"
    | "laurel"
    | "collar"
    | "hood"
    | "frost"
    | "glasses"
    | "lantern"
    | "dossier"
    | "earrings"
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
  "alt-female": {
    bgTop: "#2c1c20",
    bgBottom: "#66402a",
    halo: "#f0d09b",
    skin: "#dda37b",
    skinShadow: "#a86f4c",
    hair: "#211310",
    coat: "#5c272c",
    accent: "#deb166",
    prop: "earrings",
    hairStyle: "sleek",
  },
  horse: {
    bgTop: "#221a12",
    bgBottom: "#573d23",
    halo: "#e8c88c",
    skin: "#6e4023",
    skinShadow: "#3f2211",
    hair: "#1d120c",
    coat: "#303d2e",
    accent: "#d6ab60",
    species: "horse",
    prop: "collar",
    hairStyle: "short",
  },
  cat: {
    bgTop: "#1c1c24",
    bgBottom: "#4d3827",
    halo: "#edd19a",
    skin: "#262326",
    skinShadow: "#141214",
    hair: "#f2eadc",
    coat: "#5e2524",
    accent: "#dfb468",
    species: "cat",
    prop: "collar",
    hairStyle: "short",
  },
  crow: {
    bgTop: "#1a2026",
    bgBottom: "#3d3328",
    halo: "#dfc99b",
    skin: "#1d1f24",
    skinShadow: "#0e1014",
    hair: "#2c313a",
    coat: "#3a281d",
    accent: "#d4a657",
    species: "crow",
    prop: "glasses",
    hairStyle: "short",
  },
  octopus: {
    bgTop: "#142429",
    bgBottom: "#3a291f",
    halo: "#e2c794",
    skin: "#9c473b",
    skinShadow: "#632720",
    hair: "#7a3026",
    coat: "#2b211b",
    accent: "#d6a95b",
    species: "octopus",
    prop: "monocle",
    hairStyle: "short",
  },
  clock: {
    bgTop: "#1a1410",
    bgBottom: "#3d291a",
    halo: "#e8ca8c",
    skin: "#59351e",
    skinShadow: "#2e190d",
    hair: "#241309",
    coat: "#3d2212",
    accent: "#d6a95b",
    species: "clock",
    prop: "collar",
    hairStyle: "short",
  },
  raccoons: {
    bgTop: "#1c201e",
    bgBottom: "#423222",
    halo: "#e5cb98",
    skin: "#6e6a64",
    skinShadow: "#3d3a36",
    hair: "#242220",
    coat: "#4a3929",
    accent: "#d1a65e",
    species: "raccoons",
    prop: "collar",
    hairStyle: "short",
  },
  elder: {
    bgTop: "#24191e",
    bgBottom: "#4f3626",
    halo: "#ebd09c",
    skin: "#d8a684",
    skinShadow: "#9c6d50",
    hair: "#e3ddd1",
    coat: "#522128",
    accent: "#dfb468",
    prop: "glasses",
    hairStyle: "wavy",
  },
  chimera: {
    bgTop: "#241d22",
    bgBottom: "#473226",
    halo: "#e5cba0",
    skin: "#cfa080",
    skinShadow: "#8d634a",
    hair: "#231a18",
    coat: "#3b2421",
    accent: "#c99d56",
    prop: "chimera",
    hairStyle: "wavy",
  },
  "uncle-u99": {
    bgTop: "#21261e",
    bgBottom: "#4d3520",
    halo: "#ebd09c",
    skin: "#dda983",
    skinShadow: "#a36c48",
    hair: "#d4cdc0",
    coat: "#3f4634",
    accent: "#d6a85c",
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

        {/* Back Hair Layer (Humans only) */}
        {!c.species && c.hairStyle === "curly" && (
          <ellipse cx="120" cy="116" rx="58" ry="62" fill={c.hair} />
        )}
        {!c.species && c.hairStyle === "bun" && (
          <>
            <circle cx="120" cy="54" r="24" fill={c.hair} />
            <ellipse cx="120" cy="112" rx="48" ry="50" fill={c.hair} />
          </>
        )}
        {!c.species && c.hairStyle === "sleek" && (
          <path d="M74,104 C70,152 72,196 84,218 L156,218 C168,196 170,152 166,104 Z" fill={c.hair} />
        )}

        {/* === NON-HUMAN MULTIVERSE SPECIES PORTRAITS (HORSE, CAT, CROW, OCTOPUS) === */}
        {c.species === "horse" && (
          <g>
            {/* Victorian tweed riding coat & ivory cravat */}
            <path d="M22,300 C26,230 62,198 120,198 C178,198 214,230 218,300 Z" fill={`url(#${uid}-coat)`} />
            <polygon points="104,198 120,248 136,198" fill="#f3e7d1" />
            <circle cx="120" cy="222" r="5" fill="#d6ab60" />
            {/* Flowing dark mane */}
            <path d="M72,72 C52,110 56,170 76,204 L98,192 L92,84 Z" fill={c.hair} />
            {/* Dignified Thoroughbred Neck & Head */}
            <path d="M84,205 L90,115 C92,80 110,60 130,64 C154,68 168,94 174,132 L180,168 C182,184 166,196 146,194 L126,188 L128,210 Z" fill={`url(#${uid}-skin)`} />
            {/* Ears */}
            <path d="M96,74 L86,42 L112,64 Z" fill={c.skin} />
            <path d="M120,66 L124,36 L138,66 Z" fill={c.skinShadow} />
            {/* Ivory blaze down muzzle */}
            <path d="M132,76 C140,104 148,136 154,166 C160,168 164,160 162,150 C156,120 148,94 140,76 Z" fill="#efe2cc" opacity="0.88" />
            {/* Soft velvet muzzle & nostril */}
            <ellipse cx="164" cy="176" rx="16" ry="13" fill="#2b1910" />
            <ellipse cx="168" cy="172" rx="4" ry="2.5" fill="#0f0906" />
            {/* Expressive Noble Eye */}
            <ellipse cx="126" cy="112" rx="8.5" ry="6" fill="#fffaf0" />
            <circle cx="127" cy="112" r="4.5" fill="#2b170b" />
            <circle cx="125" cy="110" r="1.6" fill="#ffffff" />
            <path d="M116,104 Q126,99 136,104" fill="none" stroke="#1d110a" strokeWidth="2.6" />
          </g>
        )}

        {c.species === "cat" && (
          <g>
            {/* Burgundy velvet collar & coat */}
            <path d="M30,300 C36,228 68,200 120,200 C172,200 204,228 210,300 Z" fill={`url(#${uid}-coat)`} />
            <polygon points="104,200 120,236 136,200" fill="#f3e8d4" />
            <circle cx="120" cy="216" r="4.5" fill="#dfb468" />
            {/* Pointed Cat Ears */}
            <polygon points="74,98 66,46 108,74" fill={c.skin} />
            <polygon points="77,90 73,58 98,76" fill="#a87974" opacity="0.5" />
            <polygon points="166,98 174,46 132,74" fill={c.skin} />
            <polygon points="163,90 167,58 142,76" fill="#a87974" opacity="0.5" />
            {/* Tuxedo Cat Head */}
            <ellipse cx="120" cy="126" rx="52" ry="48" fill={c.skin} />
            {/* White tuxedo muzzle & chin */}
            <path d="M90,144 Q120,126 150,144 Q146,174 120,174 Q94,174 90,144 Z" fill="#f2eadc" />
            {/* Judgmental Golden Cat Eyes */}
            <ellipse cx="99" cy="118" rx="11" ry="7.5" fill="#e5b34c" />
            <ellipse cx="99" cy="118" rx="3" ry="6.8" fill="#120c08" />
            <circle cx="96" cy="115" r="1.5" fill="#fff" />
            <ellipse cx="141" cy="118" rx="11" ry="7.5" fill="#e5b34c" />
            <ellipse cx="141" cy="118" rx="3" ry="6.8" fill="#120c08" />
            <circle cx="138" cy="115" r="1.5" fill="#fff" />
            {/* Heavy judgmental eyelids */}
            <line x1="87" y1="113" x2="111" y2="115" stroke={c.skin} strokeWidth="4" />
            <line x1="129" y1="115" x2="153" y2="113" stroke={c.skin} strokeWidth="4" />
            {/* Nose, mouth & crisp whiskers */}
            <polygon points="115,134 125,134 120,140" fill="#c78383" />
            <path d="M110,148 Q120,143 130,148" fill="none" stroke="#36261d" strokeWidth="2.2" />
            <g stroke="#e8dcc7" strokeWidth="1.4" opacity="0.78">
              <line x1="56" y1="138" x2="94" y2="142" />
              <line x1="54" y1="148" x2="94" y2="148" />
              <line x1="184" y1="138" x2="146" y2="142" />
              <line x1="186" y1="148" x2="146" y2="148" />
            </g>
          </g>
        )}

        {c.species === "crow" && (
          <g>
            {/* Feathered shoulders & antique waistcoat */}
            <path d="M36,300 C42,226 76,192 120,192 C164,192 198,226 204,300 Z" fill={`url(#${uid}-coat)`} />
            <path d="M76,204 C76,144 90,82 124,72 C154,66 168,94 162,140 C158,176 154,200 156,210 Z" fill={c.skin} />
            {/* Sharp dark beak */}
            <path d="M148,108 L202,120 L152,136 Z" fill="#3a3b40" stroke="#121316" strokeWidth="1.5" />
            <line x1="150" y1="122" x2="196" y2="122" stroke="#111214" strokeWidth="1.6" />
            {/* Glossy head sheen */}
            <path d="M98,84 Q126,68 148,88" fill="none" stroke="#5c6778" strokeWidth="3.5" opacity="0.55" />
            {/* Alert Eye + Tiny Round Brass Spectacle */}
            <circle cx="132" cy="106" r="8" fill="#111" stroke="#d4a657" strokeWidth="2.4" />
            <circle cx="132" cy="106" r="3.5" fill="#fff8e8" />
            <circle cx="133" cy="106" r="2" fill="#0b0b0c" />
            <circle cx="132" cy="106" r="13" fill="none" stroke="#d4a657" strokeWidth="2.2" />
            {/* Shiny stolen fork glint in beak corner */}
            <path d="M92,220 L148,220" stroke="#d4a657" strokeWidth="1.5" opacity="0.6" />
          </g>
        )}

        {c.species === "octopus" && (
          <g>
            {/* Formal Victorian Waistcoat */}
            <path d="M30,300 C36,226 68,200 120,200 C172,200 204,226 210,300 Z" fill={`url(#${uid}-coat)`} />
            <polygon points="104,200 120,248 136,200" fill="#efe2cc" />
            {/* Curling Gentleman Tentacles */}
            <path d="M88,166 C60,184 44,218 56,242 C66,258 84,244 76,230" fill="none" stroke={c.skin} strokeWidth="14" strokeLinecap="round" />
            <path d="M152,166 C180,184 196,218 184,242 C174,258 156,244 164,230" fill="none" stroke={c.skin} strokeWidth="14" strokeLinecap="round" />
            <path d="M104,174 C92,210 92,248 104,274" fill="none" stroke={c.skinShadow} strokeWidth="11" strokeLinecap="round" />
            <path d="M136,174 C148,210 148,248 136,274" fill="none" stroke={c.skinShadow} strokeWidth="11" strokeLinecap="round" />
            {/* Bulbous Dignified Mantle */}
            <ellipse cx="120" cy="106" rx="46" ry="56" fill={`url(#${uid}-skin)`} />
            <ellipse cx="120" cy="148" rx="36" ry="26" fill={c.skin} />
            {/* Distinguished Eyes + Brass Monocle */}
            <ellipse cx="102" cy="134" rx="9" ry="7" fill="#f7e8c4" />
            <rect x="96" y="132" width="12" height="3.5" rx="1.5" fill="#1c110d" />
            <ellipse cx="138" cy="134" rx="9" ry="7" fill="#f7e8c4" />
            <rect x="132" y="132" width="12" height="3.5" rx="1.5" fill="#1c110d" />
            <circle cx="138" cy="134" r="14" fill="rgba(226,199,148,0.12)" stroke="#d6a95b" strokeWidth="2.6" />
            <path d="M152,138 Q162,168 156,210" fill="none" stroke="#d6a95b" strokeWidth="1.5" strokeDasharray="3 2" />
          </g>
        )}

        {c.species === "clock" && (
          <g>
            {/* Tall Antique Mahogany Grandfather Clock Body */}
            <path d="M56,300 L64,174 L176,174 L184,300 Z" fill="#3a2112" stroke="#c99b52" strokeWidth="2" />
            <rect x="84" y="186" width="72" height="106" rx="4" fill="#180e08" stroke="#9e743b" strokeWidth="1.5" />
            {/* Brass Pendulum */}
            <line x1="120" y1="188" x2="128" y2="254" stroke="#d8ad64" strokeWidth="2.5" />
            <circle cx="128" cy="258" r="14" fill="#d8ad64" stroke="#7d5620" strokeWidth="2" />
            {/* Ornate Hood & Crown */}
            <path d="M50,174 L56,74 Q120,28 184,74 L190,174 Z" fill="#4f2d18" stroke="#d4a657" strokeWidth="2.2" />
            {/* Ivory Clock Face with Uncanny Human Eyes Peering Above the Hands */}
            <circle cx="120" cy="118" r="46" fill="#f2e6cf" stroke="#b58842" strokeWidth="3.5" />
            {/* Roman ticks */}
            <line x1="120" y1="76" x2="120" y2="83" stroke="#2a1b10" strokeWidth="2.5" />
            <line x1="120" y1="153" x2="120" y2="160" stroke="#2a1b10" strokeWidth="2.5" />
            <line x1="78" y1="118" x2="85" y2="118" stroke="#2a1b10" strokeWidth="2.5" />
            <line x1="155" y1="118" x2="162" y2="118" stroke="#2a1b10" strokeWidth="2.5" />
            {/* Uncanny alert human eyes inside the clock face */}
            <ellipse cx="104" cy="108" rx="7.5" ry="5" fill="#fffaf0" stroke="#3a2515" strokeWidth="1.2" />
            <circle cx="104" cy="108" r="3" fill="#21140b" />
            <ellipse cx="136" cy="108" rx="7.5" ry="5" fill="#fffaf0" stroke="#3a2515" strokeWidth="1.2" />
            <circle cx="136" cy="108" r="3" fill="#21140b" />
            {/* Clock Hands forming a dry deadpan mustache/frown */}
            <line x1="120" y1="126" x2="96" y2="138" stroke="#1e130b" strokeWidth="3" strokeLinecap="round" />
            <line x1="120" y1="126" x2="146" y2="132" stroke="#1e130b" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="120" cy="126" r="3.5" fill="#7d221f" />
          </g>
        )}

        {c.species === "raccoons" && (
          <g>
            {/* Suspiciously Bulky Trench Coat */}
            <path d="M22,300 C26,214 58,184 120,184 C182,184 214,214 218,300 Z" fill="#4a3929" stroke="#241a12" strokeWidth="2" />
            {/* Coat Lapels & Red Tie */}
            <polygon points="88,184 120,248 152,184" fill="#efe2cc" />
            <polygon points="113,196 127,196 124,244 120,252 116,244" fill="#7d221f" />
            {/* Second raccoon peeking nervously out between the coat buttons */}
            <ellipse cx="120" cy="224" rx="22" ry="13" fill="#5c5852" />
            <ellipse cx="111" cy="224" rx="6" ry="3.5" fill="#181615" />
            <ellipse cx="129" cy="224" rx="6" ry="3.5" fill="#181615" />
            <circle cx="111" cy="224" r="1.8" fill="#f7ebd4" />
            <circle cx="129" cy="224" r="1.8" fill="#f7ebd4" />
            {/* Top Raccoon Head (The Spokesperson) */}
            <polygon points="74,98 68,62 102,82" fill="#5c5852" />
            <polygon points="166,98 172,62 138,82" fill="#5c5852" />
            <ellipse cx="120" cy="126" rx="52" ry="44" fill="#75716a" />
            {/* Classic Black Bandit Mask */}
            <ellipse cx="97" cy="120" rx="20" ry="13" fill="#1b1918" />
            <ellipse cx="143" cy="120" rx="20" ry="13" fill="#1b1918" />
            {/* Bright Serious Eyes */}
            <circle cx="98" cy="120" r="4.5" fill="#f7ebd4" />
            <circle cx="99" cy="120" r="2.2" fill="#0d0b0a" />
            <circle cx="142" cy="120" r="4.5" fill="#f7ebd4" />
            <circle cx="141" cy="120" r="2.2" fill="#0d0b0a" />
            {/* White Muzzle & Tiny Black Nose */}
            <ellipse cx="120" cy="144" rx="22" ry="16" fill="#ebe3d5" />
            <ellipse cx="120" cy="138" rx="6" ry="4" fill="#171412" />
            {/* Tiny Serious Fedora perched slightly crooked */}
            <ellipse cx="120" cy="76" rx="58" ry="10" fill="#2c2119" />
            <path d="M84,76 L92,46 Q120,40 148,46 L156,76 Z" fill="#3a2b20" />
            <rect x="88" y="68" width="64" height="6" fill="#7d221f" />
          </g>
        )}

        {/* === HUMAN PORTRAIT LAYERS === */}
        {!c.species && (
          <g>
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
            <path d="M84,126 L156,126 L152,150 Q120,166 88,150 Z" fill="#0d2233" stroke="#9ec9d8" strokeWidth="1.5" />
          </g>
        )}

        {c.prop === "earrings" && (
          <g>
            {/* Warm pearl drop earrings + gold neckline clasp */}
            <circle cx="77" cy="134" r="3.5" fill="#f7ebd5" stroke="#c99c52" strokeWidth="1.2" />
            <circle cx="163" cy="134" r="3.5" fill="#f7ebd5" stroke="#c99c52" strokeWidth="1.2" />
            <path d="M96,192 Q120,214 144,192" fill="none" stroke="#d9ae66" strokeWidth="2" opacity="0.85" />
          </g>
        )}

        {c.prop === "chimera" && (
          <g>
            {/* Antique torn daguerreotype splice seam — warm sepia & brass, zero neon */}
            <path
              d="M120,38 L116,96 L124,132 L115,174 L123,235 L118,300"
              fill="none"
              stroke="#efe0c2"
              strokeWidth="2.4"
              opacity="0.85"
            />
            <path
              d="M123,38 L119,96 L127,132 L118,174 L126,235 L121,300"
              fill="none"
              stroke="#7d221f"
              strokeWidth="1.6"
              opacity="0.7"
            />
            {/* Subtle aged plate exposure shift on right half */}
            <rect x="121" y="0" width="119" height="300" fill="#181210" opacity="0.22" />
          </g>
        )}

        {c.prop === "monocle" && (
          <g>
            {/* Uncle Barnaby — silver side tufts, mustache, antique brass monocle, crooked bow tie */}
            <path d="M68,94 Q54,84 64,74 Q58,64 74,76" fill="#dfd9cb" />
            <path d="M172,94 Q186,84 176,74 Q182,64 166,76" fill="#dfd9cb" />
            <path
              d="M95,142 Q108,134 120,141 Q132,134 146,143 Q132,151 120,145 Q108,151 95,142 Z"
              fill="#e3ded2"
            />
            <circle
              cx="138"
              cy="116"
              r="15"
              fill="rgba(235,208,156,0.14)"
              stroke="#d6a85c"
              strokeWidth="2.8"
            />
            <path
              d="M153,119 Q166,148 160,196"
              fill="none"
              stroke="#d6a85c"
              strokeWidth="1.6"
              strokeDasharray="3 2"
            />
            <g transform="translate(120, 198) rotate(-6)">
              <polygon points="-22,-9 0,0 -22,9" fill="#7d221f" stroke="#d9ae66" strokeWidth="1.1" />
              <polygon points="22,-9 0,0 22,9" fill="#7d221f" stroke="#d9ae66" strokeWidth="1.1" />
              <circle cx="0" cy="0" r="4" fill="#c99748" />
            </g>
          </g>
        )}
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
