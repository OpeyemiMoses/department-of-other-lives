"use client";

import React from "react";
import { motion } from "framer-motion";

interface RealityVistaArtProps {
  realityCode: string;
  accentColor?: string;
  className?: string;
  children?: React.ReactNode;
}

const WORLD_PALETTES: Record<
  string,
  { skyTop: string; skyMid: string; skyBot: string; accent: string; silhouette: string; motif: "spires" | "neon" | "peaks" | "ruins" | "blossom" | "eclipse" | "floating" }
> = {
  R01: { skyTop: "#1a2544", skyMid: "#5b486d", skyBot: "#f0ab6a", accent: "#ffe19e", silhouette: "#1f1829", motif: "spires" },
  R02: { skyTop: "#20243d", skyMid: "#5c3b5c", skyBot: "#d97a54", accent: "#f8c083", silhouette: "#1a1426", motif: "spires" },
  R03: { skyTop: "#142230", skyMid: "#2c4c5e", skyBot: "#73999f", accent: "#a8e6f0", silhouette: "#0f1c26", motif: "ruins" },
  R04: { skyTop: "#24193d", skyMid: "#593b82", skyBot: "#f2c179", accent: "#fff0b5", silhouette: "#19112b", motif: "floating" },
  R05: { skyTop: "#161a38", skyMid: "#36457d", skyBot: "#93a8f0", accent: "#c7d4ff", silhouette: "#101429", motif: "floating" },
  R06: { skyTop: "#0c1824", skyMid: "#1e374a", skyBot: "#53798c", accent: "#9dd2e8", silhouette: "#08111a", motif: "peaks" },
  R07: { skyTop: "#2a1f16", skyMid: "#6e4c2e", skyBot: "#dca562", accent: "#ffe3a3", silhouette: "#21150c", motif: "ruins" },
  R08: { skyTop: "#0b1a22", skyMid: "#1d454c", skyBot: "#58998f", accent: "#92ffe4", silhouette: "#071317", motif: "ruins" },
  R09: { skyTop: "#3d7ab8", skyMid: "#94c4e8", skyBot: "#ffe6b5", accent: "#fff5cf", silhouette: "#455a6e", motif: "spires" },
  R10: { skyTop: "#240a0e", skyMid: "#6e1c1a", skyBot: "#d95b2b", accent: "#ffae52", silhouette: "#170608", motif: "eclipse" },
  R11: { skyTop: "#0f1838", skyMid: "#2d286e", skyBot: "#b0458e", accent: "#78f3ff", silhouette: "#0a0e24", motif: "neon" },
  R12: { skyTop: "#0c1e2e", skyMid: "#1f475e", skyBot: "#689cb3", accent: "#a3f3ff", silhouette: "#091521", motif: "peaks" },
  R13: { skyTop: "#1d1c2e", skyMid: "#4d385c", skyBot: "#cc869c", accent: "#ffd4e5", silhouette: "#141221", motif: "blossom" },
  R14: { skyTop: "#170b2b", skyMid: "#4b185e", skyBot: "#c43f7e", accent: "#ff9ed2", silhouette: "#10061f", motif: "neon" },
  R15: { skyTop: "#291a3d", skyMid: "#664085", skyBot: "#f099b8", accent: "#ffe5f0", silhouette: "#1c112b", motif: "blossom" },
  R16: { skyTop: "#122138", skyMid: "#2d5280", skyBot: "#85c7e8", accent: "#d1f5ff", silhouette: "#0c1829", motif: "floating" },
  R17: { skyTop: "#1c122e", skyMid: "#452969", skyBot: "#9659b8", accent: "#ddb5ff", silhouette: "#120a21", motif: "floating" },
  R18: { skyTop: "#081624", skyMid: "#183b57", skyBot: "#6aa8cc", accent: "#b8f4ff", silhouette: "#050f1a", motif: "peaks" },
  R19: { skyTop: "#1c0e0e", skyMid: "#591d1d", skyBot: "#b85c2e", accent: "#ffd278", silhouette: "#120808", motif: "eclipse" },
  R20: { skyTop: "#0c071c", skyMid: "#36186b", skyBot: "#b86ef2", accent: "#ffe99e", silhouette: "#080414", motif: "eclipse" },
};

export function RealityVistaArt({
  realityCode,
  className = "",
  children,
}: RealityVistaArtProps) {
  // R09 uses our crisp 1376x768 generated Utopia HD painting!
  if (realityCode === "R09") {
    return (
      <div className={`relative overflow-hidden ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/art/reality-perfect.jpg"
          alt="R09 — The Perfect Life"
          className="h-full w-full object-cover"
        />
        {children}
      </div>
    );
  }

  const p = WORLD_PALETTES[realityCode] || WORLD_PALETTES.R01;
  const uid = `vista-${realityCode}`;

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <svg
        viewBox="0 0 800 460"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full block"
        aria-label={`Reality ${realityCode} vista`}
      >
        <defs>
          <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={p.skyTop} />
            <stop offset="56%" stopColor={p.skyMid} />
            <stop offset="100%" stopColor={p.skyBot} />
          </linearGradient>
          <radialGradient id={`${uid}-sun`} cx="50%" cy="44%" r="42%">
            <stop offset="0%" stopColor={p.accent} stopOpacity="0.9" />
            <stop offset="40%" stopColor={p.skyBot} stopOpacity="0.4" />
            <stop offset="100%" stopColor={p.skyTop} stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="800" height="460" fill={`url(#${uid}-sky)`} />
        <circle cx="400" cy="185" r="220" fill={`url(#${uid}-sun)`} />

        {/* Crisp Stars & Celestial Astrolabe Arcs */}
        {[70, 145, 220, 310, 495, 580, 665, 735].map((x, i) => (
          <circle
            key={x}
            cx={x}
            cy={34 + ((i * 29) % 110)}
            r={i % 2 === 0 ? 1.8 : 1.1}
            fill={p.accent}
            opacity={0.75}
          />
        ))}
        <circle cx="400" cy="185" r="118" fill="none" stroke={p.accent} strokeWidth="1" opacity="0.28" strokeDasharray="5 7" />
        <circle cx="400" cy="185" r="158" fill="none" stroke={p.accent} strokeWidth="0.8" opacity="0.18" />

        {/* Celestial Centerpiece */}
        {p.motif === "eclipse" ? (
          <g>
            <circle cx="400" cy="160" r="56" fill={p.accent} opacity="0.85" />
            <circle cx="400" cy="160" r="48" fill="#09050c" />
          </g>
        ) : (
          <circle cx="400" cy="170" r="46" fill={p.accent} opacity="0.72" />
        )}

        {/* Motif Architecture / Landscapes */}
        {p.motif === "floating" && (
          <g fill={p.silhouette}>
            <path d="M295,180 L505,180 L470,224 L400,264 L330,224 Z" opacity="0.92" />
            <rect x="378" y="98" width="44" height="84" />
            <polygon points="370,98 400,52 430,98" />
            <rect x="336" y="132" width="26" height="50" />
            <rect x="438" y="128" width="28" height="54" />
            <circle cx="400" cy="134" r="10" fill={p.accent} />
            <path d="M110,210 L215,210 L185,244 L140,244 Z" opacity="0.72" />
            <path d="M585,204 L695,204 L665,240 L615,240 Z" opacity="0.72" />
          </g>
        )}

        {p.motif === "peaks" && (
          <g>
            <polygon points="0,460 170,180 340,460" fill={p.silhouette} opacity="0.6" />
            <polygon points="180,460 400,130 620,460" fill={p.silhouette} opacity="0.82" />
            <polygon points="460,460 650,175 800,460" fill={p.silhouette} opacity="0.7" />
            <polygon points="400,130 356,204 388,194 400,214 420,192 444,204" fill={p.accent} opacity="0.55" />
          </g>
        )}

        {p.motif === "spires" && (
          <g fill={p.silhouette}>
            <path d="M0,460 L0,300 L90,265 L140,295 L230,220 L270,255 L350,150 L400,104 L450,150 L530,245 L605,212 L680,275 L800,240 L800,460 Z" />
            {/* Warm golden castle/city windows */}
            {[245, 368, 396, 424, 590, 622].map((wx) => (
              <rect key={wx} x={wx} y="255" width="7" height="16" rx="3" fill={p.accent} opacity="0.8" />
            ))}
          </g>
        )}

        {p.motif === "neon" && (
          <g>
            <g fill={p.silhouette}>
              <rect x="40" y="170" width="90" height="290" />
              <rect x="155" y="130" width="110" height="330" />
              <rect x="295" y="185" width="85" height="275" />
              <rect x="420" y="145" width="105" height="315" />
              <rect x="550" y="115" width="115" height="345" />
              <rect x="685" y="175" width="85" height="285" />
            </g>
            {/* Glowing Cyber-Victorian neon sign strips */}
            <rect x="172" y="155" width="74" height="6" rx="3" fill={p.accent} />
            <rect x="440" y="175" width="65" height="6" rx="3" fill="#ff73b9" />
            <rect x="572" y="145" width="72" height="6" rx="3" fill={p.accent} />
            <rect x="315" y="215" width="46" height="5" rx="2" fill="#ffe180" />
          </g>
        )}

        {p.motif === "ruins" && (
          <g fill={p.silhouette}>
            <rect x="0" y="340" width="800" height="120" />
            {/* Ancient stone aqueduct arches */}
            {[70, 210, 350, 490, 630].map((ax) => (
              <g key={ax}>
                <rect x={ax} y="220" width="26" height="130" />
                <path d={`M${ax + 24},256 Q${ax + 82},200 ${ax + 142},256 L${ax + 142},220 L${ax + 24},220 Z`} />
              </g>
            ))}
          </g>
        )}

        {p.motif === "blossom" && (
          <g>
            <path d="M0,365 Q240,320 460,360 T800,340 L800,460 L0,460 Z" fill={p.silhouette} />
            {/* Stylized glowing twilight sakura tree */}
            <path d="M560,380 Q545,280 510,230 Q470,190 410,185" fill="none" stroke={p.silhouette} strokeWidth="20" strokeLinecap="round" />
            <circle cx="475" cy="182" r="72" fill="#f69ec4" opacity="0.88" />
            <circle cx="545" cy="166" r="64" fill="#ffb8d9" opacity="0.92" />
            <circle cx="420" cy="202" r="52" fill="#e87bb0" opacity="0.85" />
            <circle cx="592" cy="204" r="46" fill="#ffcee6" opacity="0.85" />
          </g>
        )}

        {p.motif === "eclipse" && (
          <g fill={p.silhouette}>
            <path d="M0,460 L0,295 L80,255 L110,295 L180,210 L215,295 L320,245 L370,190 L430,190 L480,245 L585,220 L655,285 L735,235 L800,290 L800,460 Z" />
          </g>
        )}

        {/* Reflective Shimmering River / Horizon Floor */}
        <rect x="0" y="370" width="800" height="90" fill="rgba(8,6,14,0.48)" />
        <ellipse cx="400" cy="402" rx="180" ry="18" fill={p.accent} opacity="0.22" />
      </svg>
      {children}
    </div>
  );
}

/**
 * Razor-Sharp Swirling Victorian Brass Portal Archway (replaces blurry 228x128 crop!)
 */
export function PortalArchwayArt({
  code,
  className = "",
}: {
  code?: string;
  className?: string;
}) {
  return (
    <div className={`relative overflow-hidden bg-[#0c0716] ${className}`}>
      <svg
        viewBox="0 0 800 500"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full block"
      >
        <defs>
          <radialGradient id="portalCore" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="24%" stopColor="#94f1ff" />
            <stop offset="56%" stopColor="#7d4cff" />
            <stop offset="84%" stopColor="#35136e" />
            <stop offset="100%" stopColor="#0d061c" />
          </radialGradient>
          <linearGradient id="portalBrass" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffe7a3" />
            <stop offset="50%" stopColor="#c98e3b" />
            <stop offset="100%" stopColor="#5e3a10" />
          </linearGradient>
        </defs>

        <rect width="800" height="500" fill="#10091c" />
        {/* Cathedral Stone Pillars */}
        <rect x="48" y="0" width="66" height="500" fill="#1b1224" stroke="#473026" strokeWidth="2" />
        <rect x="686" y="0" width="66" height="500" fill="#1b1224" stroke="#473026" strokeWidth="2" />
        {/* Burgundy Hanging Banners */}
        <polygon points="140,0 200,0 200,220 170,255 140,220" fill="#5e171e" stroke="#c99346" strokeWidth="2" />
        <polygon points="600,0 660,0 660,220 630,255 600,220" fill="#5e171e" stroke="#c99346" strokeWidth="2" />

        {/* Swirling Dimensional Vortex */}
        <circle cx="400" cy="250" r="185" fill="url(#portalCore)" />
        <motion.g
          animate={{ rotate: 360 }}
          transition={{ duration: 14, repeat: Infinity, ease: "linear" }}
          style={{ transformOrigin: "400px 250px" }}
        >
          <circle cx="400" cy="250" r="150" fill="none" stroke="#c6f7ff" strokeWidth="3" strokeDasharray="34 22" opacity="0.7" />
          <circle cx="400" cy="250" r="112" fill="none" stroke="#ffd885" strokeWidth="2.5" strokeDasharray="24 18" opacity="0.8" />
          <circle cx="400" cy="250" r="72" fill="none" stroke="#ffffff" strokeWidth="2" strokeDasharray="16 14" opacity="0.85" />
        </motion.g>

        {/* Ornate Riveted Brass Archway Ring */}
        <circle cx="400" cy="250" r="192" fill="none" stroke="url(#portalBrass)" strokeWidth="22" />
        <circle cx="400" cy="250" r="208" fill="none" stroke="#f5cf82" strokeWidth="2" strokeDasharray="8 12" />
        <circle cx="400" cy="250" r="176" fill="none" stroke="#3f230b" strokeWidth="3" />

        {/* Polished Marble Floor Reflection */}
        <rect x="0" y="425" width="800" height="75" fill="rgba(14,8,24,0.84)" />
        <ellipse cx="400" cy="442" rx="190" ry="22" fill="#88d8ff" opacity="0.34" />
        {code && (
          <text
            x="400"
            y="262"
            textAnchor="middle"
            fill="#140924"
            fontSize="44"
            fontFamily="Georgia, serif"
            fontWeight="bold"
            letterSpacing="6"
          >
            {code}
          </text>
        )}
      </svg>
    </div>
  );
}

/**
 * Razor-Sharp Reality Bleed Dimensional Rift Banner (replaces blurry 144x50 crop!)
 */
export function RealityBleedBanner({ className = "" }: { className?: string }) {
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <svg
        viewBox="0 0 600 180"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full block"
      >
        <defs>
          <linearGradient id="bleedSky" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1b0933" />
            <stop offset="50%" stopColor="#591d7d" />
            <stop offset="100%" stopColor="#942b4d" />
          </linearGradient>
        </defs>
        <rect width="600" height="180" fill="url(#bleedSky)" />
        {/* Glowing Sky Fracture */}
        <path
          d="M270,0 L292,46 L264,84 L310,124 L288,180"
          fill="none"
          stroke="#e4b3ff"
          strokeWidth="6"
          opacity="0.7"
        />
        <path
          d="M270,0 L292,46 L264,84 L310,124 L288,180"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.5"
        />
        <path
          d="M365,0 L345,56 L380,96 L354,180"
          fill="none"
          stroke="#8ae8ff"
          strokeWidth="2.5"
          opacity="0.7"
        />
        {/* Victorian City Silhouette */}
        <path
          d="M0,180 L0,124 L36,104 L62,124 L112,78 L142,118 L206,88 L234,126 L310,94 L350,124 L415,72 L456,120 L515,92 L560,124 L600,100 L600,180 Z"
          fill="#10061c"
        />
        {/* Glowing Windows */}
        {[118, 212, 316, 422, 524].map((x) => (
          <rect key={x} x={x} y="128" width="6" height="10" fill="#ffd87d" opacity="0.85" />
        ))}
      </svg>
    </div>
  );
}
