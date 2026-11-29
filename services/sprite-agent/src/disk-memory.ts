import fs from "node:fs";
import path from "node:path";
import os from "node:os";

/**
 * Haunted Linux Filesystem Engine living directly inside the Fly.io Sprite.
 * Every Subject gets a real persistent directory on disk where their Alternate Selves,
 * Watson, and Anomaly U-99 (The Unprunable Relative) silently leave hidden files,
 * deleted drafts, psych evals, and Form 44-B audit trails.
 *
 * When a Subject snoops on a forbidden file, the Sprite records the real read timestamp
 * in `.snoop_receipts.json` so the AI agents catch them red-handed in future chats!
 */

export interface SpriteDiskFileMeta {
  name: string;
  fullPath: string;
  sizeBytes: number;
  inode: number;
  mode: string;
  ownerLabel: string;
  classification: "FORBIDDEN" | "REDACTED" | "CONTRABAND" | "AUDIT_LOG" | "USER_PLANTED";
  mtime: string;
  atime: string;
  snoopedCount: number;
  lastSnoopedAt: string | null;
}

export interface SpriteDiskSnoopReceipt {
  fileName: string;
  readAt: string;
  ownerLabel: string;
}

export interface SpriteHostTelemetry {
  hostname: string;
  platform: string;
  kernel: string;
  pid: number;
  uptimeSeconds: number;
  memoryRssMb: number;
  storageRoot: string;
  runningInSprite: boolean;
}

function getStorageRoot(): string {
  if (process.env.DOOL_DISK_ROOT) return process.env.DOOL_DISK_ROOT;
  const spriteHome = "/home/sprite";
  try {
    if (fs.existsSync(spriteHome) && fs.statSync(spriteHome).isDirectory()) {
      const target = path.join(spriteHome, "annex-memory");
      fs.mkdirSync(target, { recursive: true });
      return target;
    }
  } catch {
    // Fall back to /tmp locally
  }
  const fallback = path.join(os.tmpdir(), "dool-annex-memory");
  fs.mkdirSync(fallback, { recursive: true });
  return fallback;
}

function sanitizeSegment(raw: string): string {
  const clean = raw.replace(/[^a-zA-Z0-9._-]/g, "_").replace(/^\.+/, "");
  return clean.slice(0, 64) || "subject_unknown";
}

function getSubjectDir(subjectCode: string): string {
  const root = getStorageRoot();
  const dir = path.join(root, sanitizeSegment(subjectCode));
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function getMetadataForFile(fileName: string): {
  ownerLabel: string;
  classification: SpriteDiskFileMeta["classification"];
} {
  if (fileName.includes("watson")) {
    return { ownerLabel: "Watson", classification: "FORBIDDEN" };
  }
  if (fileName.includes("unsent_draft") || fileName.includes("deleted_drafts")) {
    return { ownerLabel: "R02 Alternate", classification: "FORBIDDEN" };
  }
  if (fileName.includes("barnaby") || fileName.includes("uncle_u99")) {
    return { ownerLabel: "Uncle Barnaby", classification: "CONTRABAND" };
  }
  if (
    fileName.includes("overnight") ||
    fileName.includes("autopsy") ||
    fileName.includes("convergence")
  ) {
    return { ownerLabel: "Department Log", classification: "REDACTED" };
  }
  if (fileName.includes("signed_forms") || fileName.includes("form_44b") || fileName.includes("ledger")) {
    return { ownerLabel: "Compliance Desk", classification: "AUDIT_LOG" };
  }
  return { ownerLabel: "Your Note", classification: "USER_PLANTED" };
}

function formatOctalMode(mode: number): string {
  const perms = mode & 0o777;
  const triad = (n: number) =>
    `${n & 4 ? "r" : "-"}${n & 2 ? "w" : "-"}${n & 1 ? "x" : "-"}`;
  return `-${triad((perms >> 6) & 7)}${triad((perms >> 3) & 7)}${triad(perms & 7)}`;
}

export function getSpriteHostTelemetry(): SpriteHostTelemetry {
  const root = getStorageRoot();
  const runningInSprite =
    Boolean(process.env.SPRITE_ID) ||
    Boolean(process.env.FLY_APP_NAME) ||
    root.startsWith("/home/sprite");
  return {
    hostname: os.hostname(),
    platform: `${os.type()} ${os.arch()}`,
    kernel: os.release(),
    pid: process.pid,
    uptimeSeconds: Math.round(os.uptime()),
    memoryRssMb: Math.round(process.memoryUsage().rss / (1024 * 1024)),
    storageRoot: root,
    runningInSprite,
  };
}

export function ensureSubjectDiskSeeded(opts: {
  subjectCode: string;
  subjectName: string;
  keyDecision: string;
  alternateNames?: string[];
}) {
  const dir = getSubjectDir(opts.subjectCode);
  const alt0 = opts.alternateNames?.[0] || `${opts.subjectName} (R02)`;
  const alt1 = opts.alternateNames?.[1] || `${opts.subjectName} (R09)`;
  const alt2 = opts.alternateNames?.[2] || `${opts.subjectName} (R12)`;
  const nowIso = new Date().toISOString();

  const initialFiles: Array<{ name: string; content: string }> = [
    {
      name: "watson_private_notes.txt",
      content: [
        `PRIVATE RECORD: DO NOT CIRCULATE TO SUBJECT`,
        `Author: Watson`,
        `Subject: ${opts.subjectName} (${opts.subjectCode})`,
        `Date: ${nowIso}`,
        ``,
        `Note 01:`,
        `${opts.subjectName} still believes they are the original version.`,
        `I have not corrected them. They grow tense whenever anyone brings up`,
        `"${opts.keyDecision.slice(0, 90)}".`,
        ``,
        `Note 02:`,
        `Around 3:11 AM last night, the R02 branch left a draft message in the`,
        `shared folder and deleted it two minutes later. I kept a copy.`,
        ``,
        `Note 03:`,
        `If ${opts.subjectName} opens this file directly, stay calm and change the subject.`,
        `Do not mention who signed Form 000-Z.`,
      ].join("\n"),
    },
    {
      name: "unsent_draft_r02.txt",
      content: [
        `RECOVERED DRAFT: DELETED BEFORE SENDING`,
        `Author: ${alt0}`,
        ``,
        `Draft 1 (2:19 AM):`,
        `Hey ${opts.subjectName}. I wasn't going to send this, especially not before`,
        `Thanksgiving. I just keep wondering if "${opts.keyDecision.slice(0, 80)}"`,
        `was actually worth it, or if you're just pretending it was so you don't`,
        `have to admit I got the better deal.`,
        ``,
        `Draft 2 (3:44 AM):`,
        `Don't let ${alt1} brag at dinner. Their life looks great from the outside`,
        `but they haven't slept through the night since last November.`,
        `Also, if you're reading my deleted drafts directly off this machine -`,
        `seriously, close the file.`,
      ].join("\n"),
    },
    {
      name: "barnaby_note.txt",
      content: [
        `FOUND TAPED TO THE INSIDE OF THE CABINET DOOR`,
        `From: Uncle Barnaby (Unlisted Branch)`,
        ``,
        `Listen ${opts.subjectName},`,
        ``,
        `They've tried to remove me from this building fourteen times and I still`,
        `have a spare key to the kitchen. Do not tell Watson I'm staying in the`,
        `storage room.`,
        ``,
        `Quick advice for dinner:`,
        `- Nobody at that table is half as happy as they claim to be, except maybe`,
        `  the version of you who was born a horse in R05.`,
        `- If you ever need the vault combination, check R08, R12, and R19.`,
        `- Do not touch the green dish I brought unless you remember 1998.`,
        ``,
        `- Barnaby`,
      ].join("\n"),
    },
    {
      name: "overnight_activity.log",
      content: [
        `[${nowIso}] Subject folder mounted for ${opts.subjectName} (${opts.subjectCode})`,
        `[${nowIso}] [${alt0}] checked whether ${opts.subjectName} was awake, then closed the door`,
        `[${nowIso}] [${alt1}] rehearsed a casual way to mention their new house at dinner`,
        `[${nowIso}] [${alt2}] attempted a phone call at 3:14 AM (line dropped)`,
        `[${nowIso}] [Barnaby] moved an extra folding chair into the dining room`,
      ].join("\n"),
    },
    {
      name: "signed_forms.log",
      content: [
        `DEPARTMENT COMPLIANCE LEDGER: SIGNED FORMS`,
        `Subject: ${opts.subjectName} (${opts.subjectCode})`,
        `[${nowIso}] No forms signed yet.`,
      ].join("\n"),
    },
  ];

  for (const f of initialFiles) {
    const target = path.join(dir, f.name);
    if (!fs.existsSync(target)) {
      fs.writeFileSync(target, f.content, "utf8");
    }
  }

  return dir;
}

function readSnoops(dir: string): SpriteDiskSnoopReceipt[] {
  const receiptPath = path.join(dir, ".snoop_receipts.json");
  try {
    if (!fs.existsSync(receiptPath)) return [];
    const parsed = JSON.parse(fs.readFileSync(receiptPath, "utf8"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveSnoops(dir: string, receipts: SpriteDiskSnoopReceipt[]) {
  const receiptPath = path.join(dir, ".snoop_receipts.json");
  fs.writeFileSync(receiptPath, JSON.stringify(receipts.slice(-40), null, 2), "utf8");
}

export function listSubjectDiskFiles(opts: {
  subjectCode: string;
  subjectName: string;
  keyDecision: string;
  alternateNames?: string[];
}): {
  directory: string;
  telemetry: SpriteHostTelemetry;
  files: SpriteDiskFileMeta[];
  snoopCount: number;
} {
  const dir = ensureSubjectDiskSeeded(opts);
  const snoops = readSnoops(dir);
  const entries = fs
    .readdirSync(dir)
    .filter((name) => !name.startsWith("."))
    .sort();

  const files: SpriteDiskFileMeta[] = entries.map((name) => {
    const fullPath = path.join(dir, name);
    const st = fs.statSync(fullPath);
    const meta = getMetadataForFile(name);
    const fileSnoops = snoops.filter((s) => s.fileName === name);
    return {
      name,
      fullPath,
      sizeBytes: st.size,
      inode: Number(st.ino),
      mode: formatOctalMode(st.mode),
      ownerLabel: meta.ownerLabel,
      classification: meta.classification,
      mtime: st.mtime.toISOString(),
      atime: st.atime.toISOString(),
      snoopedCount: fileSnoops.length,
      lastSnoopedAt:
        fileSnoops.length > 0
          ? fileSnoops[fileSnoops.length - 1].readAt
          : null,
    };
  });

  return {
    directory: dir,
    telemetry: getSpriteHostTelemetry(),
    files,
    snoopCount: snoops.length,
  };
}

export function readSubjectDiskFile(opts: {
  subjectCode: string;
  subjectName: string;
  keyDecision: string;
  fileName: string;
  alternateNames?: string[];
}): {
  file: SpriteDiskFileMeta;
  content: string;
  snoopAlert: string;
} {
  const dir = ensureSubjectDiskSeeded(opts);
  const safeName = path.basename(opts.fileName);
  if (safeName.startsWith(".") || safeName !== opts.fileName) {
    throw new Error("Invalid file path requested.");
  }
  const fullPath = path.join(dir, safeName);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`File "${safeName}" does not exist on Sprite disk.`);
  }

  const content = fs.readFileSync(fullPath, "utf8");
  const st = fs.statSync(fullPath);
  const meta = getMetadataForFile(safeName);

  // Record real snoop receipt on disk!
  const nowIso = new Date().toISOString();
  const snoops = readSnoops(dir);
  snoops.push({
    fileName: safeName,
    readAt: nowIso,
    ownerLabel: meta.ownerLabel,
  });
  saveSnoops(dir, snoops);

  // Also append to activity log so the machine records it
  if (safeName !== "overnight_activity.log") {
    appendDiskLog(
      opts.subjectCode,
      "overnight_activity.log",
      `[${nowIso}] ${opts.subjectName} opened "${safeName}" (${meta.ownerLabel} noticed)`
    );
  }

  const fileSnoops = snoops.filter((s) => s.fileName === safeName);
  return {
    file: {
      name: safeName,
      fullPath,
      sizeBytes: st.size,
      inode: Number(st.ino),
      mode: formatOctalMode(st.mode),
      ownerLabel: meta.ownerLabel,
      classification: meta.classification,
      mtime: st.mtime.toISOString(),
      atime: nowIso,
      snoopedCount: fileSnoops.length,
      lastSnoopedAt: nowIso,
    },
    content,
    snoopAlert:
      meta.classification === "FORBIDDEN"
        ? `Access logged, ${meta.ownerLabel} now knows you opened ${safeName}.`
        : `Read from the Sprite's persistent disk (${safeName}).`,
  };
}

export function writeSubjectDiskFile(opts: {
  subjectCode: string;
  subjectName: string;
  keyDecision: string;
  fileName: string;
  content: string;
}): {
  file: SpriteDiskFileMeta;
  message: string;
} {
  const dir = ensureSubjectDiskSeeded(opts);
  const cleanBase = sanitizeSegment(opts.fileName).replace(/\.(exe|sh)$/i, ".txt");
  const finalName = cleanBase.includes(".") ? cleanBase : `${cleanBase}.txt`;
  const fullPath = path.join(dir, finalName);
  const nowIso = new Date().toISOString();

  const header = `# PLANTED BY PRIME SUBJECT ${opts.subjectName} (${opts.subjectCode}) AT ${nowIso}\n\n`;
  fs.writeFileSync(fullPath, `${header}${opts.content.trim().slice(0, 2000)}\n`, "utf8");

  appendDiskLog(
    opts.subjectCode,
    "overnight_activity.log",
    `[${nowIso}] ${opts.subjectName} left a note on disk: "${finalName}"`
  );

  const st = fs.statSync(fullPath);
  return {
    file: {
      name: finalName,
      fullPath,
      sizeBytes: st.size,
      inode: Number(st.ino),
      mode: formatOctalMode(st.mode),
      ownerLabel: "Your Note",
      classification: "USER_PLANTED",
      mtime: st.mtime.toISOString(),
      atime: st.atime.toISOString(),
      snoopedCount: 0,
      lastSnoopedAt: null,
    },
    message: `Saved "${finalName}" to the agent's disk. Everyone at the table can see it now.`,
  };
}

export function appendDiskLog(subjectCode: string, fileName: string, line: string) {
  try {
    const dir = getSubjectDir(subjectCode);
    const fullPath = path.join(dir, path.basename(fileName));
    fs.appendFileSync(fullPath, `\n${line}`, "utf8");
  } catch {
    // Non-fatal logging failure
  }
}

export function recordFormAuditOnDisk(opts: {
  subjectCode: string;
  subjectName: string;
  keyDecision: string;
  formCode: string;
  formTitle: string;
  selectedOption: string;
  targetAlternate?: string | null;
}): {
  receiptStamp: string;
  ledgerPath: string;
} {
  const dir = ensureSubjectDiskSeeded(opts);
  const nowIso = new Date().toISOString();
  const stamp = `${opts.formCode.replace(/\s+/g, "-")}-${Math.floor(1000 + Math.random() * 9000)}`;
  const entry = `[${nowIso}] [${stamp}] ${opts.formCode} ("${opts.formTitle}") | Signed by ${opts.subjectName} | Choice: "${opts.selectedOption}"${opts.targetAlternate ? ` | Target: ${opts.targetAlternate}` : ""}`;
  appendDiskLog(opts.subjectCode, "signed_forms.log", entry);
  appendDiskLog(
    opts.subjectCode,
    "overnight_activity.log",
    `[${nowIso}] ${opts.subjectName} signed ${opts.formCode}: "${opts.selectedOption}"`
  );
  return {
    receiptStamp: stamp,
    ledgerPath: path.join(dir, "signed_forms.log"),
  };
}

/**
 * Summarizes recent Sprite disk snoops, signed forms, and user-planted files
 * so EVERY AI module reacts naturally and dryly when relevant.
 */
export function buildSpriteDiskContextForPrompt(subjectCode?: string): string {
  if (!subjectCode) return "";
  try {
    const dir = getSubjectDir(subjectCode);
    if (!fs.existsSync(dir)) return "";

    const notes: string[] = [];

    const snoops = readSnoops(dir);
    if (snoops.length > 0) {
      const uniqueFiles = Array.from(new Set(snoops.slice(-6).map((s) => s.fileName)));
      notes.push(
        `PRIVATE FILES OPENED BY PLAYER: ${uniqueFiles.join(", ")} (You may casually bring up that they were snooping if it fits naturally.)`
      );
    }

    for (const ledgerName of ["signed_forms.log", "form_44b_ledger.log"]) {
      const ledgerPath = path.join(dir, ledgerName);
      if (fs.existsSync(ledgerPath)) {
        const lines = fs
          .readFileSync(ledgerPath, "utf8")
          .split("\n")
          .filter((l) => l.includes("Signed by") || l.includes("SIGNED BY"))
          .slice(-3);
        if (lines.length > 0) {
          notes.push(`FORMS THE PLAYER SIGNED: ${lines.join(" | ")}`);
        }
      }
    }

    const standard = new Set([
      "watson_private_notes.txt",
      "watson_private_psych_eval.txt",
      "unsent_draft_r02.txt",
      "alt_r02_deleted_drafts.md",
      "barnaby_note.txt",
      "uncle_u99_contraband_note.txt",
      "overnight_activity.log",
      "autopsy_of_choices_not_made.log",
      "signed_forms.log",
      "form_44b_ledger.log",
      "convergence_minutes.log",
      "internal_affairs_case.txt",
      "crime_ledger.log",
      "tribunal_transcript.txt",
      "alibi_1998_forged.txt",
      "barnaby_contraband.log",
      "reality_r00_draft.txt",
    ]);
    const manhuntNow = readManhuntState(subjectCode);
    const heatCooled = manhuntNow.heat <= 0 && !manhuntNow.warrantIssued;
    const planted = fs
      .readdirSync(dir)
      .filter(
        (f) =>
          !f.startsWith(".") &&
          !standard.has(f) &&
          !(heatCooled && f.endsWith("_last_will.txt"))
      )
      .slice(-2);
    for (const fileName of planted) {
      const snippet = fs
        .readFileSync(path.join(dir, fileName), "utf8")
        .replace(/^#.*$/gm, "")
        .trim()
        .slice(0, 180);
      if (snippet) {
        notes.push(
          `NOTE THE PLAYER LEFT IN THE BACKROOM ("${fileName}"): "${snippet}"`
        );
      }
    }

    return notes.join("\n");
  } catch {
    return "";
  }
}

/* ========================================================================= */
/* PERSISTENT REALITY CRIMES, TIME RIFTS & INTERNAL AFFAIRS MANHUNT STATE    */
/* ========================================================================= */

export interface ManhuntEvidence {
  id: string;
  title: string;
  detail: string;
  location: string;
  heatWeight: number;
  status: "ACTIVE" | "BURIED" | "TAMPERED" | "FRAMED";
  createdAt: string;
  coverUpNote?: string;
}

export interface WorldRiftRecord {
  id: string;
  actionType: "STEAL_LIFE" | "ELIMINATE_SELF" | "CUSTOM_PARADOX";
  targetName: string;
  targetReality: string;
  headline: string;
  narrative: string;
  riftEffect: string;
  createdAt: string;
}

export interface BoardStickyNote {
  id: string;
  author: string;
  text: string;
  createdAt: string;
}

export interface IdentityContamination {
  fromName: string;
  fromReality: string;
  trait: string;
  crossedOutOrigin: string;
  acquiredAt: string;
}

export interface TribunalRecord {
  id: string;
  verdict: string;
  narrative: string;
  defenseMove: string;
  createdAt: string;
}

export interface PilotedSelfInfo {
  id: string;
  name: string;
  realityCode: string;
  title: string;
  species: string;
}

export interface ContrabandItem {
  code: "ALIBI_1998" | "BORROWED_LUCK" | "KEY_R00";
  name: string;
  effect: string;
  used: boolean;
  acquiredAt: string;
}

export interface ManhuntState {
  heat: number;
  warrantIssued: boolean;
  stolenLives: Array<{
    name: string;
    realityCode: string;
    title: string;
    stolenAt: string;
  }>;
  eliminatedSelves: Array<{
    name: string;
    realityCode: string;
    eliminatedAt: string;
  }>;
  framedTargets: string[];
  rifts: WorldRiftRecord[];
  evidence: ManhuntEvidence[];
  coverUpLog: Array<{
    timestamp: string;
    move: string;
    outcome: string;
    summary: string;
  }>;
  stickyNotes: BoardStickyNote[];
  ghostFiles: Array<{
    realityCode: string;
    name: string;
    fileName: string;
    excerpt: string;
    createdAt: string;
  }>;
  identityDrift: {
    level: number;
    contaminations: IdentityContamination[];
    abandonedR01: boolean;
  };
  tribunalHistory: TribunalRecord[];
  activeVerdictStamp: string | null;
  pilotedSelf: PilotedSelfInfo | null;
  contraband: ContrabandItem[];
  guaranteedNextCoverUp: boolean;
  unlockedR00: boolean;
  r00Log: string[];
}

function createEmptyManhunt(): ManhuntState {
  return {
    heat: 0,
    warrantIssued: false,
    stolenLives: [],
    eliminatedSelves: [],
    framedTargets: [],
    rifts: [],
    evidence: [],
    coverUpLog: [],
    stickyNotes: [],
    ghostFiles: [],
    identityDrift: {
      level: 0,
      contaminations: [],
      abandonedR01: false,
    },
    tribunalHistory: [],
    activeVerdictStamp: null,
    pilotedSelf: null,
    contraband: [],
    guaranteedNextCoverUp: false,
    unlockedR00: false,
    r00Log: [],
  };
}

export function readManhuntState(subjectCode: string): ManhuntState {
  const empty = createEmptyManhunt();
  try {
    const dir = getSubjectDir(subjectCode);
    const file = path.join(dir, ".manhunt_state.json");
    if (!fs.existsSync(file)) return empty;
    const parsed = JSON.parse(fs.readFileSync(file, "utf8")) as Partial<ManhuntState>;
    return {
      heat: typeof parsed.heat === "number" ? parsed.heat : 0,
      warrantIssued: Boolean(parsed.warrantIssued),
      stolenLives: Array.isArray(parsed.stolenLives) ? parsed.stolenLives : [],
      eliminatedSelves: Array.isArray(parsed.eliminatedSelves) ? parsed.eliminatedSelves : [],
      framedTargets: Array.isArray(parsed.framedTargets) ? parsed.framedTargets : [],
      rifts: Array.isArray(parsed.rifts) ? parsed.rifts : [],
      evidence: Array.isArray(parsed.evidence) ? parsed.evidence : [],
      coverUpLog: Array.isArray(parsed.coverUpLog) ? parsed.coverUpLog : [],
      stickyNotes: Array.isArray(parsed.stickyNotes) ? parsed.stickyNotes : [],
      ghostFiles: Array.isArray(parsed.ghostFiles) ? parsed.ghostFiles : [],
      identityDrift: {
        level:
          typeof parsed.identityDrift?.level === "number"
            ? parsed.identityDrift.level
            : Array.isArray(parsed.stolenLives)
              ? parsed.stolenLives.length
              : 0,
        contaminations: Array.isArray(parsed.identityDrift?.contaminations)
          ? parsed.identityDrift.contaminations
          : [],
        abandonedR01: Boolean(parsed.identityDrift?.abandonedR01),
      },
      tribunalHistory: Array.isArray(parsed.tribunalHistory) ? parsed.tribunalHistory : [],
      activeVerdictStamp:
        typeof parsed.activeVerdictStamp === "string" ? parsed.activeVerdictStamp : null,
      pilotedSelf: parsed.pilotedSelf || null,
      contraband: Array.isArray(parsed.contraband) ? parsed.contraband : [],
      guaranteedNextCoverUp: Boolean(parsed.guaranteedNextCoverUp),
      unlockedR00: Boolean(parsed.unlockedR00),
      r00Log: Array.isArray(parsed.r00Log) ? parsed.r00Log : [],
    };
  } catch {
    return empty;
  }
}

export function writeRawDiskFile(
  subjectCode: string,
  fileName: string,
  content: string
): string {
  const dir = getSubjectDir(subjectCode);
  fs.mkdirSync(dir, { recursive: true });
  const safeName = path.basename(fileName).replace(/[^a-zA-Z0-9._-]/g, "_");
  const full = path.join(dir, safeName);
  fs.writeFileSync(full, content, "utf8");
  return safeName;
}

export function deleteRawDiskFile(subjectCode: string, fileName: string): void {
  try {
    const dir = getSubjectDir(subjectCode);
    const safeName = path.basename(fileName).replace(/[^a-zA-Z0-9._-]/g, "_");
    const full = path.join(dir, safeName);
    if (fs.existsSync(full)) {
      fs.unlinkSync(full);
    }
  } catch {
    // Non-fatal
  }
}

export function writeManhuntState(
  subjectCode: string,
  subjectName: string,
  state: ManhuntState
): ManhuntState {
  const dir = getSubjectDir(subjectCode);
  fs.mkdirSync(dir, { recursive: true });
  const clampedHeat = Math.max(0, Math.min(100, Math.round(state.heat)));
  const warrantActive = clampedHeat >= 100 || (clampedHeat > 0 && state.warrantIssued);
  const heatCleared = clampedHeat === 0 && !warrantActive;

  // When Heat dies down to 0%, collective amnesia kicks in: active clues go cold and IA sticky notes fade!
  const normalized: ManhuntState = {
    ...state,
    heat: clampedHeat,
    warrantIssued: warrantActive,
    evidence: heatCleared
      ? state.evidence.map((e) =>
          e.status === "ACTIVE"
            ? {
                ...e,
                status: "BURIED" as const,
                coverUpNote: "Heat died down to 0%; inquiry went cold and witnesses forgot.",
              }
            : e
        )
      : state.evidence,
    stickyNotes: heatCleared
      ? state.stickyNotes.filter((n) => n.author !== "Internal Affairs")
      : state.stickyNotes,
  };
  fs.writeFileSync(
    path.join(dir, ".manhunt_state.json"),
    JSON.stringify(normalized, null, 2),
    "utf8"
  );

  // Mirror human-readable Internal Affairs case file right into the Sprite Backroom Files!
  const activeEv = normalized.evidence.filter((e) => e.status === "ACTIVE");
  const buriedEv = normalized.evidence.filter((e) => e.status !== "ACTIVE");
  const lines = heatCleared
    ? [
        `D.O.O.L. INTERNAL AFFAIRS: CLOSED ARCHIVE RECORD`,
        `SUBJECT: ${subjectName} (${subjectCode})`,
        `SUSPICION HEAT: 0% | STATUS: COLD CASE (COLLECTIVE AMNESIA IN EFFECT)`,
        ``,
        `All active heat has dissipated. Department staff, Watson, and dinner guests no longer recall prior timeline accusations against ${subjectName}.`,
      ]
    : [
        `D.O.O.L. INTERNAL AFFAIRS: ACTIVE SUSPECT DOSSIER`,
        `PRIME SUSPECT: ${subjectName} (${subjectCode})`,
        `SUSPICION HEAT: ${normalized.heat}% | WARRANT ISSUED: ${normalized.warrantIssued ? "YES (CONTAINMENT ACTIVE)" : "PENDING"}`,
        `STOLEN IDENTITIES: ${normalized.stolenLives.map((s) => `${s.name} (${s.realityCode})`).join(", ") || "None"}`,
        `ELIMINATED ALTERNATE SELVES: ${normalized.eliminatedSelves.map((s) => `${s.name} (${s.realityCode})`).join(", ") || "None"}`,
        `FRAMED SCAPEGOATS: ${normalized.framedTargets.join(", ") || "None"}`,
        ``,
        `ACTIVE INCRIMINATING EVIDENCE (${activeEv.length}):`,
        ...(activeEv.length > 0
          ? activeEv.map((e) => `- [${e.id}] ${e.title} (${e.location}): ${e.detail}`)
          : ["- None currently exposed."]),
        ``,
        `BURIED / TAMPERED / REDIRECTED EVIDENCE (${buriedEv.length}):`,
        ...(buriedEv.length > 0
          ? buriedEv.map((e) => `- [${e.status}] ${e.title}: ${e.coverUpNote || "Altered"}`)
          : ["- None."]),
      ];
  fs.writeFileSync(
    path.join(dir, "internal_affairs_case.txt"),
    lines.join("\n"),
    "utf8"
  );

  return normalized;
}

export function buildWorldCrimeContext(subjectCode?: string): string {
  if (!subjectCode) return "";
  const state = readManhuntState(subjectCode);
  const bits: string[] = [];

  // When Heat has died down to 0% (and no warrant is active), EVERYONE forgets past crimes!
  // Only active Body-Swap piloting still applies if the player is literally wearing another body right now.
  if (state.heat <= 0 && !state.warrantIssued) {
    if (state.pilotedSelf) {
      bits.push(
        `PLAYER IS CURRENTLY BODY-SWAPPED INTO: ${state.pilotedSelf.name} (${state.pilotedSelf.realityCode}, form: ${state.pilotedSelf.species})`
      );
    }
    return bits.join("\n");
  }

  bits.push(`INTERNAL AFFAIRS SUSPICION HEAT ON PLAYER: ${state.heat}%${state.warrantIssued ? " (ARREST WARRANT ACTIVE!)" : ""}`);
  if (state.eliminatedSelves.length > 0) {
    bits.push(
      `ALTERNATE SELVES MURDERED/ERASED BY PLAYER: ${state.eliminatedSelves.map((e) => `${e.name} (${e.realityCode})`).join(", ")}`
    );
  }
  if (state.stolenLives.length > 0) {
    bits.push(
      `LIVES STOLEN BY PLAYER: ${state.stolenLives.map((s) => `${s.name} (${s.realityCode}: ${s.title})`).join(", ")}`
    );
  }
  if (state.framedTargets.length > 0) {
    bits.push(`PEOPLE PLAYER TRIED TO FRAME: ${state.framedTargets.join(", ")}`);
  }
  const activeEv = state.evidence.filter((e) => e.status === "ACTIVE").slice(-3);
  if (activeEv.length > 0) {
    bits.push(
      `UNBURIED EVIDENCE AGAINST PLAYER: ${activeEv.map((e) => e.title).join(" | ")}`
    );
  }
  if (state.rifts.length > 0) {
    const latest = state.rifts[0];
    bits.push(`LATEST REALITY RIFT: ${latest.headline} (${latest.riftEffect})`);
  }
  if (state.identityDrift.contaminations.length > 0) {
    bits.push(
      `IDENTITY CONTAMINATION (PLAYER PICKED UP STOLEN LIFE HABITS): ${state.identityDrift.contaminations.map((c) => `${c.trait} (from ${c.fromReality})`).join(" | ")}`
    );
  }
  if (state.activeVerdictStamp) {
    bits.push(`INTERNAL AFFAIRS TRIBUNAL VERDICT ON PLAYER: ${state.activeVerdictStamp}`);
  }
  if (state.pilotedSelf) {
    bits.push(
      `PLAYER IS CURRENTLY BODY-SWAPPED INTO: ${state.pilotedSelf.name} (${state.pilotedSelf.realityCode}, form: ${state.pilotedSelf.species})`
    );
  }
  return bits.join("\n");
}
