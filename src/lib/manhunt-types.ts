export interface EvidenceItemPayload {
  id: string;
  title: string;
  detail: string;
  location: string;
  heatWeight: number;
  status: "ACTIVE" | "BURIED" | "PLANTED" | "EXPOSED";
  createdAt: string;
}

export interface StickyNotePayload {
  id: string;
  author: string;
  text: string;
  createdAt: string;
}

export interface GhostFilePayload {
  filename: string;
  victimName: string;
  realityCode: string;
  createdAt: string;
}

export interface IdentityContaminationPayload {
  fromName: string;
  fromReality: string;
  trait: string;
  acquiredAt: string;
}

export interface TribunalRecordPayload {
  id: string;
  verdict: string;
  narrative: string;
  defenseMove: string;
  createdAt: string;
}

export interface PilotedSelfPayload {
  id: string;
  name: string;
  realityCode: string;
  title: string;
  species: string;
}

export interface ContrabandItemPayload {
  code: "ALIBI_1998" | "BORROWED_LUCK" | "KEY_R00";
  name: string;
  effect: string;
  used: boolean;
  acquiredAt: string;
}

export interface ManhuntStatePayload {
  heat: number;
  warrantIssued: boolean;
  stolenLives: Array<{
    name: string;
    realityCode: string;
    stolenAt: string;
    title: string;
  }>;
  eliminatedSelves: Array<{
    name: string;
    realityCode: string;
    eliminatedAt: string;
  }>;
  framedScapegoats: Array<{
    name: string;
    framedAt: string;
    evidenceTitle: string;
  }>;
  evidence: EvidenceItemPayload[];
  stickyNotes?: StickyNotePayload[];
  ghostFiles?: GhostFilePayload[];
  identityDrift?: {
    level: number;
    contaminations: IdentityContaminationPayload[];
    abandonedR01: boolean;
  };
  tribunalHistory?: TribunalRecordPayload[];
  activeVerdictStamp?: string | null;
  pilotedSelf?: PilotedSelfPayload | null;
  contraband?: ContrabandItemPayload[];
  guaranteedNextCoverUp?: boolean;
  unlockedR00?: boolean;
  r00Log?: string[];
  lastUpdatedAt?: string;
}
