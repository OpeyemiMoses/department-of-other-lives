/**
 * End-to-End Integration & Two-Account Shared-World / Privacy Isolation Verification
 * Runs against live Next.js + PostgreSQL + Fly Sprite Agent Service.
 */

const BASE = process.env.DOOL_BASE_URL || "http://127.0.0.1:3000";

function assert(cond, msg) {
  if (!cond) {
    throw new Error(`ASSERTION FAILED: ${msg}`);
  }
}

class ClientSession {
  constructor(label) {
    this.label = label;
    this.cookie = "";
  }

  async req(path, opts = {}) {
    const headers = {
      "Content-Type": "application/json",
      ...(opts.headers || {}),
    };
    if (this.cookie) headers["Cookie"] = this.cookie;

    const res = await fetch(`${BASE}${path}`, {
      ...opts,
      headers,
    });

    const setCookie = res.headers.get("set-cookie");
    if (setCookie) {
      const m = setCookie.match(/dool_session=[^;]+/);
      if (m) this.cookie = m[0];
    }

    const data = await res.json().catch(() => ({}));
    return { status: res.status, ok: res.ok, data };
  }
}

async function main() {
  console.log(`[VERIFY] Testing live D.O.O.L. stack at ${BASE}`);

  // 1. Health & 20 Canonical Realities
  const anon = new ClientSession("anon");
  const health = await anon.req("/api/health");
  assert(health.ok && health.data.database?.connected, "PostgreSQL must be connected");
  assert(
    health.data.database.canonicalRealitiesSeeded === 20,
    `Expected 20 seeded realities, got ${health.data.database.canonicalRealitiesSeeded}`
  );
  assert(health.data.sprite?.reachable, "Sprite Agent Service must be reachable");
  console.log(
    `✓ [1/9] Health OK | 20 realities seeded | Sprite runtime: ${health.data.sprite.runtime}`
  );

  // 2. Register Account A via Form 001-A
  const suffix = Date.now().toString().slice(-6);
  const clientA = new ClientSession("Account-A");
  const regA = await clientA.req("/api/onboarding/register-subject", {
    method: "POST",
    body: JSON.stringify({
      email: `maya.${suffix}@dool.test`,
      password: "archive-passphrase-A",
      displayName: "Maya Lin",
      nickname: "May",
      originLocation: "Seattle",
      occupation: "Cartographer",
      keyDecision: "Left a corporate architecture firm to map forgotten coastal towns.",
      regret: "Never asking my grandfather about his 1974 ledger.",
      ambition: "Publishing an atlas of vanished places.",
      signature: "Maya Lin",
    }),
  });
  assert(regA.status === 201 && regA.data.subject, `Account A registration failed: ${JSON.stringify(regA.data)}`);
  assert(regA.data.subject.alternateLives.length === 5, "Account A must have 5 generated alternate lives");
  const subjectA = regA.data.subject;
  console.log(`✓ [2/9] Account A registered: ${subjectA.subjectCode} (5 alternate lives created)`);

  // 3. Watson Conversation + Memory Persistence
  const watsonReply = await clientA.req("/api/watson", {
    method: "POST",
    body: JSON.stringify({
      message: "Watson, why did my file arrive before I was born? Who signed 1989 ink?",
      contextTag: "office",
    }),
  });
  assert(watsonReply.ok && watsonReply.data.watsonMessage?.content, "Watson must reply");
  const watsonHist = await clientA.req("/api/watson");
  assert(
    watsonHist.data.conversation.messages.length >= 5,
    "Watson conversation history must persist initial 3 arrival lines + new exchange"
  );
  console.log(
    `✓ [3/9] Watson replied (${watsonReply.data.proposal.expression}) & persisted ${watsonHist.data.conversation.messages.length} messages`
  );

  // 4. Enter Reality R08 & Scan Anomaly
  const enterR08 = await clientA.req("/api/realities/R08/enter", {
    method: "POST",
    body: JSON.stringify({ anomalyId: "ANOM-R08-A" }),
  });
  assert(enterR08.ok && enterR08.data.visitedRealities.includes("R08"), "R08 transit must persist");
  assert(enterR08.data.newDiscovery?.id === "ANOM-R08-A", "Anomaly ANOM-R08-A must be logged");
  console.log("✓ [4/9] Reality R08 entered & anomaly ANOM-R08-A persisted");

  // 5. Case 001 Evidence Inspection, Board Link & Persisted Decision
  const ev1 = await clientA.req("/api/investigations/CASE-001/evidence", {
    method: "POST",
    body: JSON.stringify({ evidenceCode: "EV-001-C", linkToEvidenceCode: "EV-001-A" }),
  });
  assert(ev1.ok && ev1.data.subjectCase.discoveredEvidenceIds.includes("EV-001-C"), "Evidence must persist");
  const dec1 = await clientA.req("/api/investigations/CASE-001/decide", {
    method: "POST",
    body: JSON.stringify({ optionKey: "expose-forgery" }),
  });
  assert(dec1.status === 201 && dec1.data.decision.worldImpactTag === "AUDIT_TRIGGERED", "Case decision must persist");
  console.log("✓ [5/9] Case 001 evidence logged, thread pinned, and ruling persisted");

  // 6. Register Independent Account B
  const clientB = new ClientSession("Account-B");
  const regB = await clientB.req("/api/onboarding/register-subject", {
    method: "POST",
    body: JSON.stringify({
      email: `devon.${suffix}@dool.test`,
      password: "archive-passphrase-B",
      displayName: "Devon Reyes",
      nickname: "Dev",
      originLocation: "Lisbon",
      occupation: "Sound Designer",
      keyDecision: "Sold my studio to record disappearing radio frequencies.",
      signature: "Devon Reyes",
    }),
  });
  assert(regB.status === 201 && regB.data.subject.alternateLives.length === 5, "Account B must register cleanly");
  const subjectB = regB.data.subject;
  console.log(`✓ [6/9] Account B registered: ${subjectB.subjectCode} (5 alternate lives created)`);

  // 7. Strict Privacy Isolation Verification (Account B cannot read Account A's private alternate self or dossier)
  const altListA = await clientA.req("/api/alternate-lives");
  const privateCharIdA = altListA.data.alternateLives[0]?.character?.id;
  assert(privateCharIdA, "Account A alternate life must have linked character ID");

  const forbiddenProbe = await clientB.req(`/api/characters/${privateCharIdA}/chat`);
  assert(
    forbiddenProbe.status === 403,
    `Expected HTTP 403 when Account B probes Account A private alternate self, got ${forbiddenProbe.status}`
  );
  const subjBCheck = await clientB.req("/api/subject");
  assert(
    !JSON.stringify(subjBCheck.data).includes("Maya Lin"),
    "Account B subject payload must never expose Account A private identity"
  );
  console.log("✓ [7/9] Strict privacy isolation verified (HTTP 403 on cross-subject alternate self probe)");

  // 8. Shared World Multiplayer: Account A (R08) + Account B (R12) both advance canonical INC-002
  const contribA = await clientA.req("/api/global-incidents/INC-002/contribute", {
    method: "POST",
    body: JSON.stringify({
      realityCode: "R08",
      evidenceCode: `ANOM-R08-${suffix}`,
      findingSummary: "Captured 144 Hz Empty Earth Tower 4 carrier wave transmitting registry hashes.",
    }),
  });
  assert(contribA.status === 201, `Account A global contribution failed: ${JSON.stringify(contribA.data)}`);

  const contribB = await clientB.req("/api/global-incidents/INC-002/contribute", {
    method: "POST",
    body: JSON.stringify({
      realityCode: "R12",
      evidenceCode: `ANOM-R12-${suffix}`,
      findingSummary: "Matched arriving Platform 12 memory residue spikes to the R08 carrier interval.",
    }),
  });
  assert(contribB.status === 201, `Account B global contribution failed: ${JSON.stringify(contribB.data)}`);

  const sharedCheckA = await clientA.req("/api/global-incidents");
  const inc002 = sharedCheckA.data.incidents.find((i) => i.code === "INC-002");
  assert(inc002, "INC-002 must exist");
  const codesSeen = inc002.contributions.map((c) => c.subjectCode);
  assert(
    codesSeen.includes(subjectA.subjectCode) && codesSeen.includes(subjectB.subjectCode),
    "Account A must see BOTH Account A and Account B verified contributions on canonical INC-002"
  );
  assert(
    !JSON.stringify(inc002).includes("Devon Reyes") &&
      !JSON.stringify(inc002).includes(`devon.${suffix}@dool.test`),
    "Global incident ledger must NEVER leak Account B's private name or email"
  );
  console.log(
    `✓ [8/9] Shared world verified across 2 accounts (INC-002 progress: ${inc002.progress}%, private PII isolated)`
  );

  // 9. Returning Player World Progression
  const tickA = await clientA.req("/api/world/tick", { method: "POST" });
  assert(tickA.ok && tickA.data.progression?.clock, "World progression tick must succeed");
  console.log(
    `✓ [9/9] Returning-player world progression OK (Cycle ${tickA.data.progression.clock.cycleNumber}, shared updates detected: ${tickA.data.progression.newSharedUpdates})`
  );

  console.log("\nALL 9 END-TO-END CHECKS PASSED.");
}

main().catch((err) => {
  console.error("\nVERIFICATION FAILED:", err);
  process.exit(1);
});
