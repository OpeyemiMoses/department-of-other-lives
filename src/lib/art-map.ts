export const WATSON_EXPRESSION_ART: Record<string, string> = {
  neutral: "/art/watson-neutral.jpg",
  amused: "/art/watson-amused.jpg",
  curious: "/art/watson-curious.jpg",
  suspicious: "/art/watson-suspicious.jpg",
  excited: "/art/watson-excited.jpg",
  concerned: "/art/watson-concerned.jpg",
  shocked: "/art/watson-shocked.jpg",
  nervous: "/art/watson-nervous.jpg",
};

export const ALTERNATE_PORTRAIT_ART = [
  "/art/alt-0.jpg",
  "/art/alt-1.jpg",
  "/art/alt-2.jpg",
  "/art/alt-3.jpg",
  "/art/alt-4.jpg",
];

export const REALITY_VISTA_ART: Record<string, string> = {
  R01: "/art/vista-1.jpg",
  R02: "/art/office-hall.jpg",
  R03: "/art/vista-4.jpg",
  R04: "/art/vista-1.jpg",
  R05: "/art/vista-7.jpg",
  R06: "/art/vista-3.jpg",
  R07: "/art/opening-desk.jpg",
  R08: "/art/vista-4.jpg",
  R09: "/art/reality-perfect.jpg",
  R10: "/art/vista-6.jpg",
  R11: "/art/vista-2.jpg",
  R12: "/art/vista-2.jpg",
  R13: "/art/vista-5.jpg",
  R14: "/art/vista-2.jpg",
  R15: "/art/vista-7.jpg",
  R16: "/art/vista-7.jpg",
  R17: "/art/vista-3.jpg",
  R18: "/art/vista-6.jpg",
  R19: "/art/office-hall.jpg",
  R20: "/art/portal-archway.jpg",
};

export function getRealityArt(code: string): string {
  return REALITY_VISTA_ART[code.toUpperCase()] || "/art/vista-1.jpg";
}

export function getWatsonExpressionArt(expression: string): string {
  return WATSON_EXPRESSION_ART[expression] || "/art/watson-curious.jpg";
}
