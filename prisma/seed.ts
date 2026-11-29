import { PrismaClient } from "@prisma/client";
import {
  CANONICAL_CASES,
  CANONICAL_GLOBAL_INCIDENTS,
  CANONICAL_REALITIES,
  CANONICAL_WITNESSES,
  REALITY_CONNECTIONS_SEED,
} from "../src/lib/canonical-data";

const prisma = new PrismaClient();

export async function seedCanonicalWorld(client: PrismaClient = prisma) {
  // 1. World Clock
  await client.worldClock.upsert({
    where: { singletonKey: "CANONICAL" },
    update: {},
    create: {
      singletonKey: "CANONICAL",
      cycleNumber: 418,
      eraLabel: "EPOCH IV — MERIDIAN DRIFT",
      anomalyIndex: 37,
    },
  });

  // 2. All 20 Canonical Realities
  const realityIdByCode = new Map<string, string>();
  for (const r of CANONICAL_REALITIES) {
    const saved = await client.reality.upsert({
      where: { code: r.code },
      update: {
        name: r.name,
        tagline: r.tagline,
        atmosphereTheme: r.atmosphereTheme,
        paletteAccent: r.paletteAccent,
        lightingMood: r.lightingMood,
        architectureStyle: r.architectureStyle,
        soundProfile: r.soundProfile,
        description: r.description,
        rules: r.rules,
        population: r.population,
        history: r.history,
        knownAnomalies: r.knownAnomalies,
        accessStatus: r.accessStatus,
        restrictionReason: r.restrictionReason ?? null,
        globalState: r.globalState,
        depthTier: r.depthTier,
      },
      create: {
        code: r.code,
        orderIndex: r.orderIndex,
        name: r.name,
        tagline: r.tagline,
        atmosphereTheme: r.atmosphereTheme,
        paletteAccent: r.paletteAccent,
        lightingMood: r.lightingMood,
        architectureStyle: r.architectureStyle,
        soundProfile: r.soundProfile,
        description: r.description,
        rules: r.rules,
        population: r.population,
        history: r.history,
        knownAnomalies: r.knownAnomalies,
        accessStatus: r.accessStatus,
        restrictionReason: r.restrictionReason ?? null,
        globalState: r.globalState,
        depthTier: r.depthTier,
      },
    });
    realityIdByCode.set(r.code, saved.id);
  }

  // 3. Reality Connections
  for (const conn of REALITY_CONNECTIONS_SEED) {
    const fromId = realityIdByCode.get(conn.from);
    const toId = realityIdByCode.get(conn.to);
    if (!fromId || !toId) continue;
    await client.realityConnection.upsert({
      where: {
        fromRealityId_toRealityId: {
          fromRealityId: fromId,
          toRealityId: toId,
        },
      },
      update: {
        connectionType: conn.connectionType,
        stability: conn.stability,
        note: conn.note,
      },
      create: {
        fromRealityId: fromId,
        toRealityId: toId,
        connectionType: conn.connectionType,
        stability: conn.stability,
        note: conn.note,
      },
    });
  }

  // 4. Three Interconnected Cases & Evidence
  for (const c of CANONICAL_CASES) {
    const savedCase = await client.case.upsert({
      where: { code: c.code },
      update: {
        title: c.title,
        subtitle: c.subtitle,
        classification: c.classification,
        priority: c.priority,
        summary: c.summary,
        openingBrief: c.openingBrief,
        connectedRealities: c.connectedRealities,
        decisionOptions: c.decisionOptions,
      },
      create: {
        code: c.code,
        title: c.title,
        subtitle: c.subtitle,
        classification: c.classification,
        priority: c.priority,
        summary: c.summary,
        openingBrief: c.openingBrief,
        connectedRealities: c.connectedRealities,
        decisionOptions: c.decisionOptions,
      },
    });

    for (const ev of c.evidence) {
      await client.evidence.upsert({
        where: { code: ev.code },
        update: {
          title: ev.title,
          evidenceType: ev.evidenceType,
          realityCode: ev.realityCode,
          summary: ev.summary,
          inspectableDetails: ev.inspectableDetails,
          hiddenClue: ev.hiddenClue,
          redactionText: ev.redactionText,
          isClassified: ev.isClassified,
        },
        create: {
          caseId: savedCase.id,
          code: ev.code,
          title: ev.title,
          evidenceType: ev.evidenceType,
          realityCode: ev.realityCode,
          summary: ev.summary,
          inspectableDetails: ev.inspectableDetails,
          hiddenClue: ev.hiddenClue,
          redactionText: ev.redactionText,
          isClassified: ev.isClassified,
        },
      });
    }
  }

  // 5. Canonical Witnesses
  for (const w of CANONICAL_WITNESSES) {
    await client.character.upsert({
      where: { code: w.code },
      update: {
        name: w.name,
        role: w.role,
        realityCode: w.realityCode,
        caseCode: w.caseCode,
        personaPrompt: w.personaPrompt,
        biography: w.biography,
        appearanceConfig: w.appearanceConfig,
        secrecyLevel: w.secrecyLevel,
        isCanonical: true,
      },
      create: {
        code: w.code,
        name: w.name,
        role: w.role,
        realityCode: w.realityCode,
        caseCode: w.caseCode,
        personaPrompt: w.personaPrompt,
        biography: w.biography,
        appearanceConfig: w.appearanceConfig,
        secrecyLevel: w.secrecyLevel,
        isCanonical: true,
      },
    });
  }

  // 6. Global Incidents
  for (const inc of CANONICAL_GLOBAL_INCIDENTS) {
    await client.globalIncident.upsert({
      where: { code: inc.code },
      update: {
        title: inc.title,
        summary: inc.summary,
        severity: inc.severity,
        affectedRealities: inc.affectedRealities,
        targetContributions: inc.targetContributions,
      },
      create: {
        code: inc.code,
        title: inc.title,
        summary: inc.summary,
        status: inc.status,
        severity: inc.severity,
        affectedRealities: inc.affectedRealities,
        timeline: inc.timeline,
        progress: inc.progress,
        targetContributions: inc.targetContributions,
      },
    });
  }

  // 7. Initial Global World Event
  const existingEvents = await client.worldEvent.count({ where: { scope: "GLOBAL" } });
  if (existingEvents === 0) {
    await client.worldEvent.createMany({
      data: [
        {
          scope: "GLOBAL",
          realityCode: "R08",
          eventType: "SIGNAL_SPIKE",
          title: "Unscheduled Carrier Pulse Detected on Empty Earth",
          summary:
            "Field monitors logged a fresh 144 Hz sweep originating from Tower 4 in R08 and terminating inside R12 Platform 12.",
          processedAt: new Date(),
        },
        {
          scope: "GLOBAL",
          realityCode: "R19",
          eventType: "ARCHIVE_NOTICE",
          title: "Department Memo: Unindexed Subject Files Surfacing",
          summary:
            "Clerks in Annex R19 report multiple leather folios predating subject registration dates. Report any matching signatures to Watson immediately.",
          processedAt: new Date(),
        },
      ],
    });
  }
}

if (require.main === module) {
  seedCanonicalWorld()
    .then(() => {
      console.log("[D.O.O.L.] Seeded 20 realities, connections, 3 cases, witnesses, and global incidents.");
    })
    .catch((err) => {
      console.error("[D.O.O.L.] Seed error:", err);
      process.exit(1);
    })
    .finally(() => prisma.$disconnect());
}
