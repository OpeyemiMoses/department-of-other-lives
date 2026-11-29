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
  subjectCode: z.string().optional(),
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
  threatenPrune: z.boolean().optional(),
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
  retaliateGlitch: z.boolean().default(false),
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

/* === WEIRD UNCLE EDITION: SPRITE DISK, CONVERGENCE TABLE, SPLICE CHIMERA & VOICEMAILS === */

export const SpriteDiskListInputSchema = z.object({
  subjectCode: z.string().min(1),
  subjectName: z.string().min(1),
  keyDecision: z.string().min(1),
  alternateNames: z.array(z.string()).optional(),
});

export const SpriteDiskReadInputSchema = SpriteDiskListInputSchema.extend({
  fileName: z.string().min(1).max(120),
});

export const SpriteDiskWriteInputSchema = SpriteDiskListInputSchema.extend({
  fileName: z.string().min(1).max(80),
  content: z.string().min(1).max(2000),
});

export const FormAuditInputSchema = z.object({
  subjectCode: z.string().min(1),
  subjectName: z.string().min(1),
  keyDecision: z.string().min(1),
  formCode: z.string().min(1).max(40),
  formTitle: z.string().min(1).max(140),
  selectedOption: z.string().min(1).max(240),
  targetAlternate: z.string().max(120).optional().nullable(),
});

export const ConvergenceParticipantSchema = z.object({
  id: z.string(),
  name: z.string(),
  title: z.string(),
  realityCode: z.string(),
  personality: z.string(),
  status: z.string(),
  secret: z.string().optional(),
  species: z.string().optional(),
  portraitVariant: z.string().optional(),
});

export const PullRealityInputSchema = z.object({
  subjectCode: z.string().min(1),
  subjectName: z.string().min(1),
  keyDecision: z.string().min(1),
  originLocation: z.string().optional().nullable(),
  occupation: z.string().optional().nullable(),
  realityCode: z.string().regex(/^R(0[2-9]|1[0-9]|20|X\d{2})$/),
  realityName: z.string().min(1),
  realityTagline: z.string().min(1),
  archetypeHint: z.string().min(1),
  species: z.string().min(1).max(60).default("human"),
  portraitVariant: z.string().min(1),
  customPrompt: z.string().max(260).optional().nullable(),
});

export const PullRealityProposalSchema = z.object({
  name: z.string().min(2).max(100),
  title: z.string().min(2).max(120),
  biography: z.string().min(25).max(800),
  personality: z.string().min(12).max(300),
  lifeEvents: z.array(z.string().min(4).max(200)).min(2).max(4),
  regrets: z.array(z.string().min(4).max(200)).min(1).max(2),
  secrets: z.array(z.string().min(4).max(200)).min(1).max(2),
  divergencePoint: z.string().min(6).max(240),
  tableArrivalLine: z.string().min(8).max(320),
});

export const ConvergenceInputSchema = z.object({
  subjectCode: z.string().min(1),
  subjectName: z.string().min(1),
  keyDecision: z.string().min(1),
  topic: z.string().min(1).max(600),
  inviteUncle: z.boolean().default(true),
  participants: z.array(ConvergenceParticipantSchema).min(1).max(16),
  deceasedNames: z.array(z.string()).max(16).default([]),
  previousLines: z
    .array(
      z.object({
        speaker: z.string(),
        realityCode: z.string(),
        text: z.string(),
        isUser: z.boolean().optional(),
      })
    )
    .max(16)
    .default([]),
  tableEvent: z
    .enum([
      "carve_turkey",
      "bow_for_grace",
      "look_under_table",
      "accuse_fake",
      "wildcard_chaos",
      "custom_action",
      "seance",
    ])
    .optional()
    .nullable(),
  customAction: z.string().max(400).optional().nullable(),
  pilotedSelf: z
    .object({
      id: z.string(),
      name: z.string(),
      realityCode: z.string(),
      title: z.string(),
      species: z.string().default("human"),
    })
    .optional()
    .nullable(),
  eventTarget: z.string().max(120).optional().nullable(),
  whisperTo: z
    .object({
      name: z.string(),
      realityCode: z.string(),
    })
    .optional()
    .nullable(),
  bodySwap: z
    .object({
      guestA: z.string(),
      guestB: z.string(),
    })
    .optional()
    .nullable(),
  turnCount: z.number().int().min(0).max(500).default(0),
});

export const ConvergenceTurnSchema = z.object({
  speakerName: z.string().min(1).max(100),
  realityCode: z.string().min(2).max(16),
  mood: z.string().min(1).max(40).default("casual"),
  text: z.string().min(2).max(520),
  interrupted: z.string().max(80).optional().nullable(),
  isUncleU99: z.boolean().default(false),
  isWhisper: z.boolean().default(false),
});

export const ConvergenceProposalSchema = z.object({
  turns: z.array(ConvergenceTurnSchema).min(1).max(6),
  tableChaosDelta: z.number().int().min(-10).max(35).default(10),
  watsonWhisper: z.string().max(260).optional().default(""),
  leakedDiskNote: z.string().max(220).optional().nullable(),
  tableEventOutcome: z.string().max(320).optional().nullable(),
});

export const SpliceInputSchema = z.object({
  subjectCode: z.string().min(1),
  subjectName: z.string().min(1),
  keyDecision: z.string().min(1),
  sourceA: ConvergenceParticipantSchema,
  sourceB: ConvergenceParticipantSchema,
});

export const SpliceProposalSchema = z.object({
  name: z.string().min(3).max(100),
  title: z.string().min(3).max(120),
  biography: z.string().min(30).max(900),
  personality: z.string().min(15).max(300),
  lifeEvents: z.array(z.string().min(4).max(200)).min(2).max(4),
  regrets: z.array(z.string().min(4).max(200)).min(1).max(2),
  secrets: z.array(z.string().min(4).max(200)).min(1).max(2),
  divergencePoint: z.string().min(8).max(260),
  openingOutburst: z.string().min(10).max(420),
});

export const VoicemailInputSchema = z.object({
  subjectCode: z.string().min(1),
  subjectName: z.string().min(1),
  keyDecision: z.string().min(1),
  callerName: z.string().min(1),
  callerTitle: z.string().min(1),
  realityCode: z.string().min(2),
  personality: z.string().default("haunted, candid"),
  secret: z.string().optional(),
  isUncleU99: z.boolean().default(false),
  isGhost: z.boolean().default(false),
});

export const VoicemailProposalSchema = z.object({
  transcript: z.string().min(20).max(520),
  recordedAtLabel: z.string().min(3).max(80),
  frequencyMhz: z.string().min(3).max(40),
  anomalyTag: z.string().min(3).max(80),
});

export const ManhuntReadInputSchema = z.object({
  subjectCode: z.string().min(1),
});

export const RealityCrimeInputSchema = z.object({
  subjectCode: z.string().min(1),
  subjectName: z.string().min(1),
  keyDecision: z.string().min(1),
  actionType: z.enum(["STEAL_LIFE", "ELIMINATE_SELF", "CUSTOM_PARADOX"]),
  targetName: z.string().min(1).max(120),
  targetReality: z.string().min(2).max(20),
  targetTitle: z.string().max(140).default("Alternate Self"),
  targetPersonality: z.string().max(300).default("guarded, sharp"),
  customDescription: z.string().max(400).optional().nullable(),
  survivingAlternates: z.array(z.string()).max(16).default([]),
});

export const RealityCrimeProposalSchema = z.object({
  headline: z.string().min(4).max(140),
  narrative: z.string().min(20).max(650),
  riftEffect: z.string().min(10).max(320),
  victimLastWords: z.string().min(6).max(320),
  stolenTitle: z.string().max(120).optional().nullable(),
  heatDelta: z.number().int().min(10).max(45).default(26),
  evidenceLeftBehind: z
    .array(
      z.object({
        title: z.string().min(4).max(120),
        detail: z.string().min(10).max(300),
        location: z.string().min(2).max(90),
        heatWeight: z.number().int().min(8).max(30).default(18),
      })
    )
    .min(1)
    .max(3),
  investigatorDispatchTitle: z.string().min(4).max(120),
  investigatorDispatchBody: z.string().min(15).max(420),
  watsonReaction: z.string().min(8).max(300),
});

export const CoverUpInputSchema = z.object({
  subjectCode: z.string().min(1),
  subjectName: z.string().min(1),
  evidenceId: z.string().optional().nullable(),
  moveType: z.enum(["BURY", "TAMPER", "FRAME", "CUSTOM", "LIE_LOW"]),
  frameTargetName: z.string().max(120).optional().nullable(),
  customScheme: z.string().max(400).optional().nullable(),
  survivingAlternates: z.array(z.string()).max(16).default([]),
});

export const CoverUpProposalSchema = z.object({
  outcome: z.enum(["CLEARED", "SHIFTED_BLAME", "BACKFIRED", "COOLED_OFF"]),
  heatDelta: z.number().int().min(-40).max(25),
  storyResult: z.string().min(15).max(520),
  coverUpNote: z.string().min(6).max(220),
  newEvidence: z
    .object({
      title: z.string().min(4).max(120),
      detail: z.string().min(10).max(300),
      location: z.string().min(2).max(90),
      heatWeight: z.number().int().min(8).max(25).default(16),
    })
    .optional()
    .nullable(),
  dispatchTitle: z.string().min(4).max(120),
  dispatchBody: z.string().min(12).max(380),
  watsonReaction: z.string().min(8).max(280),
});

export const TribunalInputSchema = z.object({
  subjectCode: z.string().min(1),
  subjectName: z.string().min(1),
  defenseType: z.enum([
    "TESTIFY",
    "BLACKMAIL_WITNESS",
    "BLAME_BARNABY",
    "BRIBE_ARBITER",
    "RIFT_ESCAPE",
    "CUSTOM",
  ]),
  defenseStatement: z.string().max(500).optional().nullable(),
  survivingAlternates: z
    .array(
      z.object({
        name: z.string(),
        realityCode: z.string(),
        title: z.string(),
        species: z.string().optional(),
      })
    )
    .max(12)
    .default([]),
});

export const TribunalProposalSchema = z.object({
  arbiterOpening: z.string().min(10).max(340),
  witnessTestimonies: z
    .array(
      z.object({
        witnessName: z.string().min(2).max(100),
        realityCode: z.string().min(2).max(16),
        statement: z.string().min(8).max(320),
      })
    )
    .min(1)
    .max(3),
  verdict: z.enum([
    "ACQUITTED ON TECHNICALITY",
    "MULTIVERSE FUGITIVE",
    "REPLACED BY WITNESS",
    "ESCAPED THROUGH RIFT",
  ]),
  verdictNarrative: z.string().min(15).max(520),
  heatAfter: z.number().int().min(0).max(80),
  watsonAside: z.string().min(8).max(280),
  globalBulletin: z.string().min(12).max(260),
});

export const ContrabandInputSchema = z.object({
  subjectCode: z.string().min(1),
  subjectName: z.string().min(1),
  itemCode: z.enum(["ALIBI_1998", "BORROWED_LUCK", "KEY_R00", "EXPLORE_R00"]),
  r00Prompt: z.string().max(300).optional().nullable(),
});

export const IdentityActionInputSchema = z.object({
  subjectCode: z.string().min(1),
  subjectName: z.string().min(1),
  action: z.enum([
    "PILOT_SELF",
    "RETURN_TO_R01",
    "REANCHOR_R01",
    "ABANDON_R01",
    "DISMISS_STICKY",
    "RESTORE_LIFE",
  ]),
  pilotedSelf: z
    .object({
      id: z.string(),
      name: z.string(),
      realityCode: z.string(),
      title: z.string(),
      species: z.string().default("human"),
    })
    .optional()
    .nullable(),
  targetSelf: z
    .object({
      name: z.string(),
      realityCode: z.string(),
      wasStatus: z.string().optional(),
    })
    .optional()
    .nullable(),
  stickyId: z.string().optional().nullable(),
});
