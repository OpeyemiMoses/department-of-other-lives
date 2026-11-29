import http from "node:http";
import { getConnectorStatus } from "./connector.js";
import {
  getSpriteHostTelemetry,
  listSubjectDiskFiles,
  readManhuntState,
  readSubjectDiskFile,
  recordFormAuditOnDisk,
  writeSubjectDiskFile,
} from "./disk-memory.js";
import {
  runCharacterRespond,
  runContinuityCheck,
  runContrabandAction,
  runConvergenceRound,
  runCoverUpMove,
  runIdentityAction,
  runPullRealitySelf,
  runRealityCrime,
  runRegistrar,
  runSpliceChimera,
  runTribunalHearing,
  runVoicemailScript,
  runWatsonProactive,
  runWatsonRespond,
} from "./orchestrator.js";
import {
  CharacterChatInputSchema,
  ContinuityCheckInputSchema,
  ContrabandInputSchema,
  ConvergenceInputSchema,
  CoverUpInputSchema,
  FormAuditInputSchema,
  IdentityActionInputSchema,
  ManhuntReadInputSchema,
  ProactiveWatsonInputSchema,
  PullRealityInputSchema,
  RealityCrimeInputSchema,
  RegistrarInputSchema,
  SpliceInputSchema,
  SpriteDiskListInputSchema,
  SpriteDiskReadInputSchema,
  SpriteDiskWriteInputSchema,
  TribunalInputSchema,
  VoicemailInputSchema,
  WatsonInputSchema,
} from "./schemas.js";

const PORT = Number(process.env.PORT || 8080);
const SERVICE_TOKEN =
  process.env.SPRITE_SERVICE_TOKEN || "dool-local-sprite-token-7x29";

function sendJson(
  res: http.ServerResponse,
  status: number,
  body: Record<string, unknown>
) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Content-Length": Buffer.byteLength(payload),
  });
  res.end(payload);
}

async function readJsonBody(req: http.IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > 1_000_000) {
      throw new Error("Payload too large");
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

function isAuthorized(req: http.IncomingMessage): boolean {
  const token = req.headers["x-dool-service-token"];
  return typeof token === "string" && token === SERVICE_TOKEN;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);

  if (req.method === "GET" && url.pathname === "/health") {
    const connector = getConnectorStatus();
    return sendJson(res, 200, {
      ok: true,
      service: "dool-sprite-agent",
      runtime: connector.runningInSprite ? "fly-sprite" : "local-node",
      connectorConfigured: connector.configured,
      connectorEndpoint: connector.endpoint,
      model: connector.model,
      modules: [
        "DIRECTOR",
        "ARCHIVIST",
        "INVESTIGATOR",
        "CHARACTER_ENGINE",
        "REGISTRAR",
        "CONTINUITY_CHECKER",
        "HAUNTED_SPRITE_DISK",
        "CONVERGENCE_TABLE",
        "PULL_REALITY_SELF",
        "TIMELINE_SPLICER",
        "VOICEMAIL_INTERCEPT",
        "REALITY_CRIME_ENGINE",
        "COVER_UP_ENGINE",
        "TRIBUNAL_ENGINE",
        "CONTRABAND_ENGINE",
        "IDENTITY_ENGINE",
      ],
      hostTelemetry: getSpriteHostTelemetry(),
      timestamp: new Date().toISOString(),
    });
  }

  if (!isAuthorized(req)) {
    return sendJson(res, 401, {
      error: "Unauthorized internal Sprite agent request.",
    });
  }

  if (req.method !== "POST") {
    return sendJson(res, 405, { error: "Method not allowed" });
  }

  try {
    const body = await readJsonBody(req);

    if (url.pathname === "/v1/registrar/generate-subject") {
      const parsed = RegistrarInputSchema.parse(body);
      const result = await runRegistrar(parsed);
      return sendJson(res, 200, { ok: true, ...result });
    }

    if (url.pathname === "/v1/watson/respond") {
      const parsed = WatsonInputSchema.parse(body);
      const result = await runWatsonRespond(parsed);
      return sendJson(res, 200, { ok: true, ...result });
    }

    if (url.pathname === "/v1/watson/proactive") {
      const parsed = ProactiveWatsonInputSchema.parse(body);
      const result = await runWatsonProactive(parsed);
      return sendJson(res, 200, { ok: true, ...result });
    }

    if (url.pathname === "/v1/character/respond") {
      const parsed = CharacterChatInputSchema.parse(body);
      const result = await runCharacterRespond(parsed);
      return sendJson(res, 200, { ok: true, ...result });
    }

    if (url.pathname === "/v1/continuity/validate-contribution") {
      const parsed = ContinuityCheckInputSchema.parse(body);
      const result = await runContinuityCheck(parsed);
      return sendJson(res, 200, { ok: true, ...result });
    }

    if (url.pathname === "/v1/disk/list") {
      const parsed = SpriteDiskListInputSchema.parse(body);
      const listing = listSubjectDiskFiles(parsed);
      return sendJson(res, 200, {
        ok: true,
        proposal: listing,
        meta: {
          module: "HAUNTED_SPRITE_DISK",
          usedConnector: false,
          provider: "fly-sprite-linux-fs",
          model: listing.telemetry.hostname,
        },
      });
    }

    if (url.pathname === "/v1/disk/read") {
      const parsed = SpriteDiskReadInputSchema.parse(body);
      const result = readSubjectDiskFile(parsed);
      return sendJson(res, 200, {
        ok: true,
        proposal: result,
        meta: {
          module: "HAUNTED_SPRITE_DISK",
          usedConnector: false,
          provider: "fly-sprite-linux-fs",
          model: "cat-audit-trap",
        },
      });
    }

    if (url.pathname === "/v1/disk/write") {
      const parsed = SpriteDiskWriteInputSchema.parse(body);
      const result = writeSubjectDiskFile(parsed);
      return sendJson(res, 200, {
        ok: true,
        proposal: result,
        meta: {
          module: "HAUNTED_SPRITE_DISK",
          usedConnector: false,
          provider: "fly-sprite-linux-fs",
          model: "prime-disk-write",
        },
      });
    }

    if (url.pathname === "/v1/disk/form-audit") {
      const parsed = FormAuditInputSchema.parse(body);
      const result = recordFormAuditOnDisk(parsed);
      return sendJson(res, 200, {
        ok: true,
        proposal: result,
        meta: {
          module: "COMPLIANCE_AUDIT",
          usedConnector: false,
          provider: "fly-sprite-linux-fs",
          model: "form-44b-seal",
        },
      });
    }

    if (url.pathname === "/v1/convergence/round") {
      const parsed = ConvergenceInputSchema.parse(body);
      const result = await runConvergenceRound(parsed);
      return sendJson(res, 200, { ok: true, ...result });
    }

    if (url.pathname === "/v1/pull-reality") {
      const parsed = PullRealityInputSchema.parse(body);
      const result = await runPullRealitySelf(parsed);
      return sendJson(res, 200, { ok: true, ...result });
    }

    if (url.pathname === "/v1/splice/create") {
      const parsed = SpliceInputSchema.parse(body);
      const result = await runSpliceChimera(parsed);
      return sendJson(res, 200, { ok: true, ...result });
    }

    if (url.pathname === "/v1/voicemail/generate") {
      const parsed = VoicemailInputSchema.parse(body);
      const result = await runVoicemailScript(parsed);
      return sendJson(res, 200, { ok: true, ...result });
    }

    if (url.pathname === "/v1/world/manhunt") {
      const parsed = ManhuntReadInputSchema.parse(body);
      const state = readManhuntState(parsed.subjectCode);
      return sendJson(res, 200, {
        ok: true,
        proposal: state,
        meta: {
          module: "REALITY_CRIME_ENGINE",
          usedConnector: false,
          provider: "fly-sprite-linux-fs",
          model: "manhunt-ledger",
        },
      });
    }

    if (url.pathname === "/v1/world/crime-event") {
      const parsed = RealityCrimeInputSchema.parse(body);
      const result = await runRealityCrime(parsed);
      return sendJson(res, 200, { ok: true, ...result });
    }

    if (url.pathname === "/v1/world/cover-up") {
      const parsed = CoverUpInputSchema.parse(body);
      const result = await runCoverUpMove(parsed);
      return sendJson(res, 200, { ok: true, ...result });
    }

    if (url.pathname === "/v1/world/tribunal") {
      const parsed = TribunalInputSchema.parse(body);
      const result = await runTribunalHearing(parsed);
      return sendJson(res, 200, { ok: true, ...result });
    }

    if (url.pathname === "/v1/world/contraband") {
      const parsed = ContrabandInputSchema.parse(body);
      const result = await runContrabandAction(parsed);
      return sendJson(res, 200, { ok: true, ...result });
    }

    if (url.pathname === "/v1/world/identity-action") {
      const parsed = IdentityActionInputSchema.parse(body);
      const result = runIdentityAction(parsed);
      return sendJson(res, 200, { ok: true, ...result });
    }

    return sendJson(res, 404, { error: "Unknown agent route" });
  } catch (err) {
    return sendJson(res, 400, {
      ok: false,
      error: err instanceof Error ? err.message : "Bad request",
    });
  }
});

server.listen(PORT, "0.0.0.0", () => {
  const connector = getConnectorStatus();
  console.log(
    `[D.O.O.L. Sprite Agent] Listening on 0.0.0.0:${PORT} | Connector configured: ${connector.configured} | Model: ${connector.model}`
  );
});
