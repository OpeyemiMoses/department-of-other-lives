import { z } from "zod";

export const RegisterSubjectPayloadSchema = z.object({
  email: z.string().trim().email("Provide a valid archival correspondence email."),
  password: z
    .string()
    .min(6, "Passphrase must be at least 6 characters.")
    .max(100),
  displayName: z
    .string()
    .trim()
    .min(2, "Enter the name by which you are known.")
    .max(80),
  nickname: z.string().trim().max(60).optional().or(z.literal("")),
  originLocation: z.string().trim().max(120).optional().or(z.literal("")),
  occupation: z.string().trim().max(120).optional().or(z.literal("")),
  keyDecision: z
    .string()
    .trim()
    .min(6, "Describe one real turning point or decision you have made.")
    .max(600),
  regret: z.string().trim().max(600).optional().or(z.literal("")),
  ambition: z.string().trim().max(600).optional().or(z.literal("")),
  signature: z
    .string()
    .trim()
    .min(2, "Sign the intake ledger before sealing.")
    .max(80),
});

export const LoginPayloadSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

export const WatsonChatPayloadSchema = z.object({
  message: z.string().trim().min(1).max(1200),
  contextTag: z.string().trim().max(80).default("office"),
  currentReality: z.string().trim().max(10).optional(),
  caseCode: z.string().trim().max(20).optional(),
});

export const WatsonProactivePayloadSchema = z.object({
  eventType: z.enum([
    "WELCOME",
    "ENTER_REALITY",
    "INSPECT_EVIDENCE",
    "MEET_ALTERNATE",
    "GLOBAL_INCIDENT_UPDATE",
    "CASE_DECISION",
    "RETURN_VISIT",
  ]),
  eventDetail: z.string().trim().min(2).max(400),
  realityCode: z.string().trim().max(10).optional(),
  caseCode: z.string().trim().max(20).optional(),
  force: z.boolean().optional(),
});

export const CharacterChatPayloadSchema = z.object({
  message: z.string().trim().min(1).max(1000),
  presentedEvidence: z
    .object({
      code: z.string().trim().min(1).max(40),
      title: z.string().trim().min(1).max(140),
      summary: z.string().trim().min(1).max(400),
    })
    .optional()
    .nullable(),
  currentTrust: z.number().int().min(0).max(100).optional(),
  threatenPrune: z.boolean().optional(),
});

export const EvidenceActionPayloadSchema = z.object({
  evidenceCode: z.string().trim().min(3).max(40),
  note: z.string().trim().max(500).optional(),
  linkToEvidenceCode: z.string().trim().max(40).optional(),
});

export const CaseDecisionPayloadSchema = z.object({
  optionKey: z.string().trim().min(2).max(60),
  rationale: z.string().trim().max(500).optional(),
});

export const GlobalContributionPayloadSchema = z.object({
  realityCode: z.string().trim().regex(/^R(0[1-9]|1[0-9]|20)$/),
  evidenceCode: z.string().trim().min(3).max(40),
  findingSummary: z
    .string()
    .trim()
    .min(10, "Provide a concise verified field observation (at least 10 characters).")
    .max(500),
});
