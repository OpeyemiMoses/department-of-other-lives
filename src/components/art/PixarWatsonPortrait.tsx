"use client";

import React from "react";
import { motion } from "framer-motion";

export type WatsonMood =
  | "neutral"
  | "curious"
  | "suspicious"
  | "excited"
  | "shocked"
  | "concerned"
  | "amused"
  | "nervous";

interface PixarWatsonPortraitProps {
  expression?: WatsonMood | string;
  size?: "sm" | "md" | "lg" | "hero";
  showBook?: boolean;
  speaking?: boolean;
  flying?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: "w-14 h-14",
  md: "w-24 h-24",
  lg: "w-44 h-44",
  hero: "w-56 h-64 sm:w-64 sm:h-72",
};

export function PixarWatsonPortrait({
  expression = "curious",
  size = "hero",
  showBook = false,
  speaking = false,
  flying = false,
  className = "",
}: PixarWatsonPortraitProps) {
  const mood = (expression || "curious") as WatsonMood;

  // Dynamic brow angles, pupil sizes, and beak animation per mood
  const leftBrowRotate =
    mood === "suspicious"
      ? 16
      : mood === "concerned" || mood === "nervous"
        ? -14
        : mood === "shocked" || mood === "excited"
          ? -10
          : mood === "curious"
            ? -8
            : 0;
  const rightBrowRotate =
    mood === "suspicious"
      ? -10
      : mood === "concerned" || mood === "nervous"
        ? 14
        : mood === "shocked" || mood === "excited"
          ? 10
          : mood === "curious"
            ? 14
            : 0;

  const pupilRadius =
    mood === "shocked"
      ? 4.2
      : mood === "excited"
        ? 9.2
        : mood === "suspicious"
          ? 6.4
          : 7.8;

  const isWinking = mood === "amused";
  const isNervous = mood === "nervous" || mood === "shocked";

  return (
    <motion.div
      animate={
        flying
          ? { y: [0, -10, 0], rotate: [-2, 2, -2] }
          : speaking
            ? { y: [0, -3, 0] }
            : { y: [0, -2, 0] }
      }
      transition={{
        duration: flying ? 1.4 : speaking ? 0.55 : 3.2,
        repeat: Infinity,
        ease: "easeInOut",
      }}
      className={`relative select-none ${SIZE_MAP[size]} ${className}`}
    >
      <svg
        viewBox={showBook ? "0 0 260 300" : "0 0 240 240"}
        className="w-full h-full drop-shadow-[0_14px_24px_rgba(0,0,0,0.65)]"
        aria-label={`Watson the Owl Detective (${mood})`}
      >
        <defs>
          <radialGradient id="wGlow" cx="50%" cy="42%" r="54%">
            <stop offset="0%" stopColor="#ffdfa3" stopOpacity="0.34" />
            <stop offset="65%" stopColor="#8c5425" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#120a06" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="wFaceCream" cx="50%" cy="40%" r="55%">
            <stop offset="0%" stopColor="#fff8e8" />
            <stop offset="72%" stopColor="#ebd3b0" />
            <stop offset="100%" stopColor="#bf9568" />
          </radialGradient>
          <linearGradient id="wFeatherBrown" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#94623d" />
            <stop offset="55%" stopColor="#653f24" />
            <stop offset="100%" stopColor="#3c2212" />
          </linearGradient>
          <linearGradient id="wHatGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#8f6342" />
            <stop offset="55%" stopColor="#5c3a22" />
            <stop offset="100%" stopColor="#351e10" />
          </linearGradient>
          <linearGradient id="wCoatGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8c623d" />
            <stop offset="55%" stopColor="#5e3d22" />
            <stop offset="100%" stopColor="#352011" />
          </linearGradient>
          <linearGradient id="wScarf" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#a82c2c" />
            <stop offset="100%" stopColor="#5e1316" />
          </linearGradient>
          <radialGradient id="wEyeIris" cx="44%" cy="38%" r="56%">
            <stop offset="0%" stopColor="#ffe17d" />
            <stop offset="52%" stopColor="#df891b" />
            <stop offset="100%" stopColor="#7a3506" />
          </radialGradient>
          <linearGradient id="wBrass" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffe9a6" />
            <stop offset="50%" stopColor="#c88d3a" />
            <stop offset="100%" stopColor="#6e4414" />
          </linearGradient>
          <linearGradient id="wBookRed" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#942b28" />
            <stop offset="50%" stopColor="#661918" />
            <stop offset="100%" stopColor="#3d0c0c" />
          </linearGradient>
        </defs>

        {/* Warm ambient halo */}
        <circle cx="120" cy="116" r="108" fill="url(#wGlow)" />

        {/* Optional Perched Red CLASSIFIED Book */}
        {showBook && (
          <g transform="translate(8, 224)">
            {/* Book Shadow */}
            <ellipse cx="122" cy="64" rx="112" ry="12" fill="rgba(0,0,0,0.55)" />
            {/* Book Pages Block */}
            <path d="M22,22 L226,22 L236,54 L28,54 Z" fill="#e6cfa4" stroke="#805b32" strokeWidth="1.5" />
            <line x1="26" y1="32" x2="229" y2="32" stroke="#c3a470" strokeWidth="1" />
            <line x1="28" y1="42" x2="232" y2="42" stroke="#c3a470" strokeWidth="1" />
            {/* Book Top Cover */}
            <path d="M14,8 L224,4 L238,26 L24,30 Z" fill="url(#wBookRed)" stroke="#d6a55b" strokeWidth="2" />
            {/* Book Spine Front */}
            <path d="M14,8 L24,30 L28,56 L14,42 Z" fill="#4f1212" stroke="#b5833e" strokeWidth="1.5" />
            {/* Brass corner mounts */}
            <path d="M210,5 L224,4 L231,14 L217,15 Z" fill="url(#wBrass)" />
            <path d="M22,19 L36,19 L39,29 L24,30 Z" fill="url(#wBrass)" />
            {/* CLASSIFIED embossed label */}
            <text
              x="128"
              y="22"
              textAnchor="middle"
              fill="#f8d892"
              fontSize="13"
              fontFamily="Georgia, serif"
              fontWeight="bold"
              letterSpacing="3"
            >
              CLASSIFIED
            </text>
            {/* Owl Talons gripping the book */}
            <g fill="#e59e3c" stroke="#7c470e" strokeWidth="1.5">
              <ellipse cx="88" cy="12" rx="6" ry="4" />
              <ellipse cx="97" cy="13" rx="6" ry="4" />
              <ellipse cx="106" cy="12" rx="5.5" ry="3.8" />
              <ellipse cx="144" cy="12" rx="5.5" ry="3.8" />
              <ellipse cx="153" cy="13" rx="6" ry="4" />
              <ellipse cx="162" cy="12" rx="6" ry="4" />
            </g>
          </g>
        )}

        {/* Group centered for Owl Detective */}
        <g transform={showBook ? "translate(10, 6)" : "translate(0, 2)"}>
          {/* Flying Wings (when flying) */}
          {flying && (
            <g>
              <motion.path
                d="M54,132 C10,96 2,64 16,52 C38,72 62,92 72,126 Z"
                fill="url(#wFeatherBrown)"
                stroke="#3d2211"
                strokeWidth="2"
                animate={{ rotate: [-12, 18, -12] }}
                style={{ transformOrigin: "62px 128px" }}
                transition={{ duration: 0.45, repeat: Infinity }}
              />
              <motion.path
                d="M186,132 C230,96 238,64 224,52 C202,72 178,92 168,126 Z"
                fill="url(#wFeatherBrown)"
                stroke="#3d2211"
                strokeWidth="2"
                animate={{ rotate: [12, -18, 12] }}
                style={{ transformOrigin: "178px 128px" }}
                transition={{ duration: 0.45, repeat: Infinity }}
              />
            </g>
          )}

          {/* Detective Trench Coat & Shoulders */}
          <path
            d="M46,220 C48,170 68,148 120,148 C172,148 192,170 194,220 Z"
            fill="url(#wCoatGrad)"
            stroke="#2a160a"
            strokeWidth="2.5"
          />
          {/* Coat Capelet / Sherlock Mantle */}
          <path
            d="M42,188 C62,158 92,150 120,150 C148,150 178,158 198,188 C176,196 146,194 120,192 C94,194 64,196 42,188 Z"
            fill="#7a5131"
            stroke="#361f0f"
            strokeWidth="2"
          />
          {/* Cream Vest & Red Tie / Burgundy Detective Scarf */}
          <path d="M98,158 L142,158 L134,216 L106,216 Z" fill="#efe0c2" stroke="#87633b" strokeWidth="1.5" />
          <path d="M114,160 L126,160 L129,204 L120,214 L111,204 Z" fill="url(#wScarf)" />
          {/* Scarf Collar Wrap */}
          <path
            d="M74,152 C92,166 148,166 166,152 C164,168 148,176 120,176 C92,176 76,168 74,152 Z"
            fill="url(#wScarf)"
            stroke="#420d0f"
            strokeWidth="2"
          />
          {/* Brass D.O.O.L. Lapel Pin */}
          <circle cx="84" cy="182" r="7.5" fill="url(#wBrass)" stroke="#4c2d0b" strokeWidth="1.5" />
          <ellipse cx="84" cy="182" rx="4.2" ry="2.4" fill="none" stroke="#3b2007" strokeWidth="1.2" />
          <circle cx="84" cy="182" r="1.4" fill="#3b2007" />

          {/* Tiny Detective Wing gesturing or holding Notebook */}
          <path
            d="M170,176 C194,180 206,196 196,214 C182,216 168,208 164,196 Z"
            fill="url(#wFeatherBrown)"
            stroke="#2f1a0d"
            strokeWidth="2"
          />

          {/* Fluffy Owl Head Base */}
          <ellipse
            cx="120"
            cy="104"
            rx="64"
            ry="58"
            fill="url(#wFeatherBrown)"
            stroke="#361f10"
            strokeWidth="2.5"
          />
          {/* Owl Ear Tufts peeking under deerstalker */}
          <path d="M62,72 L46,48 L78,60 Z" fill="#6b4225" stroke="#361f10" strokeWidth="2" />
          <path d="M178,72 L194,48 L162,60 Z" fill="#6b4225" stroke="#361f10" strokeWidth="2" />

          {/* Heart-shaped Cream Facial Disc */}
          <path
            d="M120,66 C88,58 64,78 66,108 C68,136 92,154 120,154 C148,154 172,136 174,108 C176,78 152,58 120,66 Z"
            fill="url(#wFaceCream)"
            stroke="#9b6e44"
            strokeWidth="2"
          />

          {/* Subtle feather speckles on forehead */}
          <path d="M114,68 L120,76 L126,68" fill="none" stroke="#996d43" strokeWidth="2" strokeLinecap="round" />

          {/* LEFT EYE */}
          <g transform="translate(92, 102)">
            <circle cx="0" cy="0" r="21" fill="#fffaf0" stroke="#7c522c" strokeWidth="2" />
            <circle cx="0" cy="0" r="16.5" fill="url(#wEyeIris)" />
            <circle cx="1.5" cy="0.5" r={pupilRadius} fill="#140c06" />
            {/* Catchlights (Pixar magic sparkle!) */}
            <circle cx="-5.5" cy="-6" r="4.5" fill="#ffffff" opacity="0.95" />
            <circle cx="5.5" cy="5.5" r="2.1" fill="#fff3c8" opacity="0.8" />
            {/* Eyelid for suspicious / concerned */}
            {mood === "suspicious" && (
              <path d="M-21,-8 L21,-2 L21,-22 L-21,-22 Z" fill="#e9cfb0" />
            )}
          </g>

          {/* RIGHT EYE (winks when amused!) */}
          <g transform="translate(148, 102)">
            {isWinking ? (
              <path
                d="M-16,2 C-8,-10 8,-10 16,2"
                fill="none"
                stroke="#3a210f"
                strokeWidth="4.2"
                strokeLinecap="round"
              />
            ) : (
              <>
                <circle cx="0" cy="0" r="21" fill="#fffaf0" stroke="#7c522c" strokeWidth="2" />
                <circle cx="0" cy="0" r="16.5" fill="url(#wEyeIris)" />
                <circle cx="-1.5" cy="0.5" r={pupilRadius} fill="#140c06" />
                <circle cx="-5.5" cy="-6" r="4.5" fill="#ffffff" opacity="0.95" />
                <circle cx="5.5" cy="5.5" r="2.1" fill="#fff3c8" opacity="0.8" />
                {mood === "suspicious" && (
                  <path d="M-21,-2 L21,-8 L21,-22 L-21,-22 Z" fill="#e9cfb0" />
                )}
              </>
            )}
          </g>

          {/* Expressive Feather Eyebrows */}
          <path
            d="M68,78 Q92,72 112,80"
            fill="none"
            stroke="#59351b"
            strokeWidth="5.5"
            strokeLinecap="round"
            transform={`rotate(${leftBrowRotate}, 90, 78)`}
          />
          <path
            d="M128,80 Q148,72 172,78"
            fill="none"
            stroke="#59351b"
            strokeWidth="5.5"
            strokeLinecap="round"
            transform={`rotate(${rightBrowRotate}, 150, 78)`}
          />

          {/* ROUND BRASS DETECTIVE SPECTACLES */}
          <g fill="none" stroke="url(#wBrass)" strokeWidth="3.6">
            <circle cx="92" cy="102" r="24" />
            <circle cx="148" cy="102" r="24" />
            <path d="M116,102 Q120,97 124,102" strokeWidth="3.2" />
            <line x1="68" y1="98" x2="55" y2="92" strokeWidth="2.8" />
            <line x1="172" y1="98" x2="185" y2="92" strokeWidth="2.8" />
          </g>
          {/* Subtle glass glint */}
          <path d="M77,88 Q83,83 90,84" fill="none" stroke="#ffffff" strokeWidth="2" opacity="0.55" strokeLinecap="round" />
          <path d="M133,88 Q139,83 146,84" fill="none" stroke="#ffffff" strokeWidth="2" opacity="0.55" strokeLinecap="round" />

          {/* Expressive Golden Beak (animates open when speaking or excited/shocked!) */}
          <g transform="translate(120, 118)">
            <path
              d="M-9,-3 Q0,-10 9,-3 L0,14 Z"
              fill="#f3a934"
              stroke="#7e4508"
              strokeWidth="1.8"
            />
            {(speaking || mood === "excited" || mood === "shocked") && (
              <motion.path
                d="M-6,4 Q0,16 6,4 Z"
                fill="#7a231c"
                animate={speaking ? { scaleY: [0.5, 1.35, 0.7, 1.2, 0.5] } : { scaleY: 1 }}
                style={{ transformOrigin: "0px 4px" }}
                transition={{ duration: 0.45, repeat: speaking ? Infinity : 0 }}
              />
            )}
          </g>

          {/* Warm cheek blush */}
          <ellipse cx="75" cy="128" rx="9" ry="5" fill="#e58c73" opacity="0.32" />
          <ellipse cx="165" cy="128" rx="9" ry="5" fill="#e58c73" opacity="0.32" />

          {/* Nervous Sweat Drop */}
          {isNervous && (
            <path
              d="M174,66 C174,66 181,76 181,80 C181,84 178,87 174,87 C170,87 167,84 167,80 C167,76 174,66 174,66 Z"
              fill="#7fd8ff"
              stroke="#2a6894"
              strokeWidth="1.4"
            />
          )}

          {/* SHERLOCK DEERSTALKER DETECTIVE HAT */}
          <g transform="translate(0, -4)">
            {/* Hat Brim */}
            <path
              d="M52,66 Q120,44 188,66 Q168,78 120,70 Q72,78 52,66 Z"
              fill="#4b2c17"
              stroke="#261308"
              strokeWidth="2.2"
            />
            {/* Hat Dome */}
            <path
              d="M66,60 C72,22 102,16 120,16 C138,16 168,22 174,60 Q120,48 66,60 Z"
              fill="url(#wHatGrad)"
              stroke="#2b170b"
              strokeWidth="2.4"
            />
            {/* Tweed Cross-Hatch Lines */}
            <path d="M96,19 L88,55" stroke="#3d2212" strokeWidth="1.4" opacity="0.55" />
            <path d="M120,16 L120,52" stroke="#3d2212" strokeWidth="1.4" opacity="0.55" />
            <path d="M144,19 L152,55" stroke="#3d2212" strokeWidth="1.4" opacity="0.55" />
            {/* Hat Top Button */}
            <circle cx="120" cy="16" r="5" fill="#3a2010" stroke="#c8944a" strokeWidth="1.2" />
            {/* Hat Band */}
            <path d="M68,54 Q120,43 172,54" fill="none" stroke="#c99044" strokeWidth="3" />
          </g>
        </g>
      </svg>
    </motion.div>
  );
}
