import { z } from "zod";

export const WatsonExpressionSchema = z.enum([
  "neutral",
  "curious",
  "suspicious",
  "excited",
  "shocked",
  "concerned",
  "amused",
  "nervous",
]);

export type WatsonExpression = z.infer<typeof WatsonExpressionSchema>;

export const RegistrarInputSchema = z.object({
  displayName: z.string().min(1).max(80),
  nickname: z.string().max(60).optional().nullable(),
  originLocation: z.string().max(120).optional().nullable(),
  occupation: z.string().max(120).optional().nullable(),
  keyDecision: z.string().min(3).max(600),
  regret: z.string().max(600).optional().nullable(),
  ambition: z.string().max(600).optional().nullable(),
});

export const AlternateLifeProposalSchema = z.object({
  realityCode: z.string().regex(/^R(0[2-9]|1[0-9]|20)$/),
  name: z.string().min(1).max(100),
  title: z.string().min(2).max(120),
  status: z.enum(["ACTIVE", "MISSING", "DECEASED", "UNREACHABLE", "CLASSIFIED"]),
  biography: z.string().min(20).max(900),
  personality: z.string().min(10).max(300),
  lifeEvents: z.array(z.string().min(4).max(200)).min(2).max(5),
  regrets: z.array(z.string().min(4).max(200)).min(1).max(3),
  secrets: z.array(z.string().min(4).max(200)).min(1).max(3),
  relationshipToOriginal: z.string().min(8).max(260),
  divergencePoint: z.string().min(8).max(260),
});

export const RegistrarProposalSchema = z.object({
  biography: z.string().min(40).max(1200),
  originalExistenceSummary: z.string().min(30).max(700),
  departmentNote: z.string().min(20).max(320),
  personalTimeline: z
    .array(
      z.object({
        year: z.string(),
        title: z.string(),
        detail: z.string(),
      })
    )
    .min(3)
    .max(5),
  alternateLives: z.array(AlternateLifeProposalSchema).length(5),
});

export const WatsonInputSchema = z.object({
  subjectName: z.string(),
  subjectCode: z.string(),
  subjectBiography: z.string(),
  keyDecision: z.string(),
  regret: z.string().optional().nullable(),
  ambition: z.string().optional().nullable(),
  userMessage: z.string().min(1).max(1200),
  contextTag: z.string().default("office"),
  recentMessages: z
    .array(z.object({ sender: z.string(), content: z.string() }))
    .max(16)
    .default([]),
  rememberedFacts: z.array(z.string()).max(20).default([]),
  activeCaseSummary: z.string().optional(),
  currentReality: z.string().optional(),
  trustScore: z.number().int().min(0).max(100).default(55),
});

export const WatsonProposalSchema = z.object({
  reply: z.string().min(4).max(900),
  expression: WatsonExpressionSchema,
  animation: z.enum([
    "speaking",
    "adjusting_glasses",
    "reading",
    "thinking",
    "reacting",
    "looking_around",
  ]),
  suggestedReplies: z.array(z.string().min(2).max(80)).min(2).max(3),
  newRememberedFact: z.string().max(180).optional().nullable(),
  trustDelta: z.number().int().min(-5).max(8).default(1),
  important: z.boolean().default(false),
});

export const ProactiveWatsonInputSchema = z.object({
  subjectName: z.string(),
  subjectCode: z.string(),
  eventType: z.string(),
  eventDetail: z.string(),
  realityCode: z.string().optional(),
  caseCode: z.string().optional(),
  rememberedFacts: z.array(z.string()).default([]),
});

export const CharacterChatInputSchema = z.object({
  subjectName: z.string(),
  subjectDecision: z.string(),
  characterName: z.string(),
  characterRole: z.string(),
  realityCode: z.string(),
  personaPrompt: z.string(),
  secrets: z.array(z.string()).default([]),
  memories: z.array(z.string()).default([]),
  recentMessages: z
    .array(z.object({ sender: z.string(), content: z.string() }))
    .max(16)
    .default([]),
  userMessage: z.string().min(1).max(1000),
  presentedEvidence: z
    .object({
      code: z.string(),
      title: z.string(),
      summary: z.string(),
    })
    .optional()
    .nullable(),
  currentTrust: z.number().int().min(0).max(100).optional(),
});

export const CharacterProposalSchema = z.object({
  reply: z.string().min(4).max(1200),
  emotionalTone: z.string().max(60),
  suggestedReplies: z.array(z.string().min(2).max(100)).min(2).max(3),
  newMemory: z.string().max(220).optional().nullable(),
  watsonObservation: z.string().max(300).optional().nullable(),
  trustDelta: z.number().int().min(-20).max(30).default(8),
  secretRevealed: z.boolean().default(false),
  contradictionCaught: z.boolean().default(false),
});

export const ContinuityCheckInputSchema = z.object({
  incidentCode: z.string(),
  incidentTitle: z.string(),
  realityCode: z.string(),
  evidenceCode: z.string(),
  findingSummary: z.string().min(10).max(500),
});

export const ContinuityCheckProposalSchema = z.object({
  verified: z.boolean(),
  canonicalNote: z.string().min(10).max(300),
  progressDelta: z.number().int().min(5).max(25),
});
