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
    return { ownerLabel: "watson@annex-r19", classification: "FORBIDDEN" };
  }
  if (fileName.includes("deleted_drafts")) {
    return { ownerLabel: "alt-r02@meridian", classification: "FORBIDDEN" };
  }
  if (fileName.includes("uncle_u99")) {
    return { ownerLabel: "u99-barnaby@/tmp", classification: "CONTRABAND" };
  }
  if (fileName.includes("autopsy") || fileName.includes("convergence")) {
    return { ownerLabel: "daemon@sprite-os", classification: "REDACTED" };
  }
  if (fileName.includes("form_44b") || fileName.includes("ledger")) {
    return { ownerLabel: "compliance@dool", classification: "AUDIT_LOG" };
  }
  return { ownerLabel: "prime@r01", classification: "USER_PLANTED" };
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
      name: "watson_private_psych_eval.txt",
      content: [
        `# DO NOT OPEN — RESTRICTED COMPANION NOTES (chmod 400)`,
        `# Author: Companion Watson (Owl Division, Annex R19)`,
        `# Subject: ${opts.subjectName} (${opts.subjectCode})`,
        `# Recorded: ${nowIso}`,
        ``,
        `CLINICAL OBSERVATION 01:`,
        `Subject still insists they are the "Original R01 Prime" branch.`,
        `I have not yet corrected them. Their blood pressure rises whenever`,
        `anyone mentions "${opts.keyDecision.slice(0, 90)}".`,
        ``,
        `CLINICAL OBSERVATION 02:`,
        `Last night at 03:11 UTC, process [alt-r12] tried to overwrite the subject's`,
        `browser tab title with "YOU ARE THE BACKUP COPY". I killed the socket before`,
        `the subject noticed. Mostly.`,
        ``,
        `CLINICAL OBSERVATION 03:`,
        `If the subject opens THIS file on the Sprite disk, act casual. Adjust spectacles.`,
        `Offer tea. Do NOT mention that Form 000-Z is already pre-signed in their handwriting.`,
      ].join("\n"),
    },
    {
      name: "alt_r02_deleted_drafts.md",
      content: [
        `# RECOVERED FROM /tmp/.trash-r02 (UNSENT DRAFTS)`,
        `# Author: ${alt0}`,
        `# Status: DELETED BEFORE TRANSMISSION (RECOVERED BY SPRITE JOURNAL)`,
        ``,
        `--- DRAFT 1 (02:19 AM, NEVER SENT) ---`,
        `Hey ${opts.subjectName}. Look, I know you think you're the main timeline because`,
        `you got the brass key first. Whatever. I just wanted to ask if taking`,
        `"${opts.keyDecision.slice(0, 80)}" actually made you happy, or if you also wake up`,
        `at 3 AM wondering what would've happened if— [DELETED]`,
        ``,
        `--- DRAFT 2 (03:44 AM, NEVER SENT) ---`,
        `Don't trust ${alt1} from R09. Their "perfect life" runs on borrowed hours`,
        `stolen from ${alt2} on Platform 12. And if you're reading this file directly`,
        `off the Linux disk right now: GET OUT OF MY DIRECTORY. Seriously, that's weird.`,
      ].join("\n"),
    },
    {
      name: "uncle_u99_contraband_note.txt",
      content: [
        `====================================================================`,
        `  ANOMALY U-99 // AUDITOR BARNABY VANCE ("THE UNPRUNABLE UNCLE")`,
        `  CURRENT HIDING SPOT: /tmp/.gravy_meridian_checkpoint_14`,
        `====================================================================`,
        ``,
        `Hey kiddo (${opts.subjectName})!`,
        ``,
        `The Department tried to prune me across FOURTEEN Fly.io Sprite checkpoints`,
        `and guess what? I hid inside a cron job! You can't evict family!`,
        ``,
        `THREE THINGS THEY DON'T WANT YOU KNOWING AT THANKSGIVING:`,
        `1. Never trust a timeline where the cranberry sauce keeps its can shape.`,
        `2. Your Vault Brass Dial code is hidden in the three unstable branches:`,
        `   R08 (Empty Earth), R12 (Platform 12), and R19 (Annex). You didn't hear it from me.`,
        `3. If you pull all five of your Alternate Selves to The Convergence Table,`,
        `   save me a folding chair. I brought a casserole from Timeline R17 (it hums at 144 Hz).`,
        ``,
        `P.S. Interested in a timeshare in a collapsed timeline? Zero property tax!`,
        `-- Uncle Barnaby (Branch U-99, Process PID ${process.pid}, unkillable)`,
      ].join("\n"),
    },
    {
      name: "autopsy_of_choices_not_made.log",
      content: [
        `[${nowIso}] [kernel/meridian] mounted /home/sprite/annex-memory/${sanitizeSegment(opts.subjectCode)}`,
        `[${nowIso}] [pid:1440] [R02/${alt0}] inspected R01 subject lock -> sighed audibly (4.2dB)`,
        `[${nowIso}] [pid:1441] [R09/${alt1}] polished porcelain smile -> memory leak detected (+14MB)`,
        `[${nowIso}] [pid:1442] [R12/${alt2}] attempted outbound voicemail on 144.000 Hz -> INTERCEPTED`,
        `[${nowIso}] [pid:1449] [U-99/Barnaby] bypassed rm -rf /branch/u99 (reason: "brought pie")`,
        `[${nowIso}] [watchdog] WARNING: Reality Bleed threshold drifting upward. Browser tab vulnerable.`,
      ].join("\n"),
    },
    {
      name: "form_44b_ledger.log",
      content: [
        `# D.O.O.L. BUREAUCRATIC COMPLIANCE LEDGER — FORM 44-B SERIES`,
        `# Subject: ${opts.subjectName} (${opts.subjectCode})`,
        `[${nowIso}] LEDGER OPENED — Awaiting first Retroactive Regret Audit signature.`,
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

  // Also append to autopsy log so the OS itself noticed!
  if (safeName !== "autopsy_of_choices_not_made.log") {
    appendDiskLog(
      opts.subjectCode,
      "autopsy_of_choices_not_made.log",
      `[${nowIso}] [AUDIT-TRAP] Subject ${opts.subjectName} opened ${safeName} (atime updated! ${meta.ownerLabel} notified)`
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
        ? `⚠ ACCESS LOGGED ON SPRITE DISK — ${meta.ownerLabel} noticed your atime read on ${safeName}!`
        : `File read directly from Fly.io Sprite filesystem (${fullPath}).`,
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
    "autopsy_of_choices_not_made.log",
    `[${nowIso}] [DISK-WRITE] Prime planted new file "${finalName}" (${opts.content.length} bytes) — all 5 alternates alerted!`
  );

  const st = fs.statSync(fullPath);
  return {
    file: {
      name: finalName,
      fullPath,
      sizeBytes: st.size,
      inode: Number(st.ino),
      mode: formatOctalMode(st.mode),
      ownerLabel: "prime@r01",
      classification: "USER_PLANTED",
      mtime: st.mtime.toISOString(),
      atime: st.atime.toISOString(),
      snoopedCount: 0,
      lastSnoopedAt: null,
    },
    message: `Written directly to Fly.io Sprite disk: ${fullPath}. Your Alternate Selves will notice this file.`,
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
  const stamp = `SEALED-${opts.formCode}-${Math.floor(1000 + Math.random() * 9000)}`;
  const entry = `[${nowIso}] [${stamp}] ${opts.formCode} ("${opts.formTitle}") | SIGNED BY ${opts.subjectName} | RULING: "${opts.selectedOption}"${opts.targetAlternate ? ` | TARGET: ${opts.targetAlternate}` : ""}`;
  appendDiskLog(opts.subjectCode, "form_44b_ledger.log", entry);
  appendDiskLog(
    opts.subjectCode,
    "autopsy_of_choices_not_made.log",
    `[${nowIso}] [COMPLIANCE] Subject signed ${opts.formCode}: "${opts.selectedOption}" — broadcasting memo to all alternate branches!`
  );
  return {
    receiptStamp: stamp,
    ledgerPath: path.join(dir, "form_44b_ledger.log"),
  };
}

/**
 * Summarizes recent Sprite disk snoops, signed Form 44-B ballots, and user-planted files
 * so EVERY AI module (Watson, Alternate Selves, Convergence Table) reacts organically!
 */
export function buildSpriteDiskContextForPrompt(subjectCode?: string): string {
  if (!subjectCode) return "";
  try {
    const dir = getSubjectDir(subjectCode);
    if (!fs.existsSync(dir)) return "";

    const notes: string[] = [];

    // 1. Snoop receipts
    const snoops = readSnoops(dir);
    if (snoops.length > 0) {
      const uniqueFiles = Array.from(new Set(snoops.slice(-6).map((s) => s.fileName)));
      notes.push(
        `SPRITE DISK SNOOP ALERT: The player recently opened hidden files on your Linux Sprite disk (/home/sprite/annex-memory): ${uniqueFiles.join(", ")}. You can call them out for snooping if it fits!`
      );
    }

    // 2. Signed Form 44-B ballots
    const ledgerPath = path.join(dir, "form_44b_ledger.log");
    if (fs.existsSync(ledgerPath)) {
      const lines = fs
        .readFileSync(ledgerPath, "utf8")
        .split("\n")
        .filter((l) => l.includes("[SEALED-"))
        .slice(-3);
      if (lines.length > 0) {
        notes.push(
          `SIGNED BUREAUCRATIC FORMS ON SPRITE DISK: ${lines.join(" || ")}`
        );
      }
    }

    // 3. User-planted files
    const standard = new Set([
      "watson_private_psych_eval.txt",
      "alt_r02_deleted_drafts.md",
      "uncle_u99_contraband_note.txt",
      "autopsy_of_choices_not_made.log",
      "form_44b_ledger.log",
      "convergence_minutes.log",
    ]);
    const planted = fs
      .readdirSync(dir)
      .filter((f) => !f.startsWith(".") && !standard.has(f))
      .slice(-2);
    for (const fileName of planted) {
      const snippet = fs
        .readFileSync(path.join(dir, fileName), "utf8")
        .replace(/^#.*$/gm, "")
        .trim()
        .slice(0, 180);
      if (snippet) {
        notes.push(
          `PRIME PLANTED FILE ON SPRITE DISK ("${fileName}"): "${snippet}"`
        );
      }
    }

    return notes.join("\n");
  } catch {
    return "";
  }
}
