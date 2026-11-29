/**
 * Dynamic, deeply weird personal detective cases built specifically around the
 * logged-in Subject's own name, origin, decision, regret, and alternate selves.
 */

export interface PersonalEvidence {
  id: string;
  code: string;
  title: string;
  evidenceType: string;
  realityCode: string;
  summary: string;
  inspectableDetails: {
    issuer?: string;
    dateStamped?: string;
    inkAnalysis?: string;
    annotations?: string[];
  };
  hiddenClue: string;
  redactionText?: string | null;
  isClassified: boolean;
}

export interface PersonalDecisionOption {
  key: string;
  label: string;
  summary: string;
  consequence: string;
  worldImpactTag: string;
}

export interface PersonalCaseDef {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  classification: string;
  priority: string;
  summary: string;
  openingBrief: string;
  connectedRealities: string[];
  evidence: PersonalEvidence[];
  decisionOptions: PersonalDecisionOption[];
}

export const PERSONAL_CASE_CODES = new Set(["CASE-004", "CASE-005", "CASE-006"]);

export function buildPersonalCasesForSubject(subject: {
  id: string;
  subjectCode: string;
  displayName: string;
  originLocation?: string | null;
  occupation?: string | null;
  keyDecision: string;
  regret?: string | null;
  ambition?: string | null;
}): PersonalCaseDef[] {
  const name = subject.displayName;
  const city = subject.originLocation?.trim() || "your home district";
  const decision = subject.keyDecision.trim();
  const regret =
    subject.regret?.trim() || "the one message you never answered";

  return [
    {
      id: `personal-case-004-${subject.id}`,
      code: "CASE-004",
      title: `The Murder of ${name}`,
      subtitle: "Personal Homicide File · You Are the Victim and the Prime Suspect",
      classification: "PERSONAL — EYES ONLY",
      priority: "CRITICAL",
      summary: `A version of ${name} from Branch R06 was found dead inside a locked dining room last Tuesday. Every fingerprint, handwriting sample, and alibi matches you.`,
      openingBrief: `The victim was carrying your exact house key, a receipt from ${city}, and a folded note mentioning "${decision.slice(0, 75)}". Interrogate your own alternate selves below before Compliance issues a warrant for R01.`,
      connectedRealities: ["R01", "R06", "R09"],
      evidence: [
        {
          id: "self-ev-4a",
          code: "SELF-4A",
          title: `Autopsy Tag — ${name} (R06)`,
          evidenceType: "FORENSIC REPORT",
          realityCode: "R06",
          summary: `Coroner logged identical dental records and fingerprints to ${subject.subjectCode}. The victim's pocket held a crumpled note referencing "${decision.slice(0, 65)}".`,
          inspectableDetails: {
            issuer: "Annex R19 Coroner's Desk",
            dateStamped: "Last Tuesday, 03:12 AM",
            inkAnalysis: "Ballpoint ink identical to the pen on your own desk.",
            annotations: [
              `No sign of forced entry; the victim let the killer inside voluntarily.`,
              `Cause of death listed in pencil: "Replaced before dessert."`,
            ],
          },
          hiddenClue: `UV INK REVEAL: Margin note in your own left-handed cursive reads — "If R01 finds this body, check R09's shoes for dining-room ash."`,
          redactionText: `SUSPECT MATCH: 99.8% BIOMETRIC OVERLAP WITH ${subject.subjectCode}`,
          isClassified: true,
        },
        {
          id: "self-ev-4b",
          code: "SELF-4B",
          title: "2:41 AM Voicemail From Your Own Number",
          evidenceType: "AUDIO TRANSCRIPT",
          realityCode: "R01",
          summary: `A 19-second call placed from your own phone in ${city} to the R06 dining room ten minutes before the victim vanished.`,
          inspectableDetails: {
            issuer: "Meridian Wiretap Bureau",
            dateStamped: "Last Tuesday, 02:41 AM",
            inkAnalysis: "Thermal print on faded archive roll.",
            annotations: [
              `Voice match: ${name}, speaking calmly: "Leave the side door unlocked. Don't tell the others."`,
              `Background sound: rhythmic scraping like hooves or a chair dragged across hardwood.`,
            ],
          },
          hiddenClue: `UV INK REVEAL: Audio analyst circled second 0:14 — "Two separate heartbeats audible on the caller's end of the line. R01 was asleep; someone cloned your voice."`,
          redactionText: null,
          isClassified: false,
        },
        {
          id: "self-ev-4c",
          code: "SELF-4C",
          title: "Unpaid Dinner Check for Six",
          evidenceType: "PHYSICAL RECEIPT",
          realityCode: "R09",
          summary: `Found folded inside a napkin beside the body. Six meals ordered in ${name}'s name; only five chairs were pushed back.`,
          inspectableDetails: {
            issuer: "Dining Room Steward",
            dateStamped: "Last Tuesday, Midnight",
            inkAnalysis: "Stamped in dried wax.",
            annotations: [
              `One plate untouched except for a single silver coin left beneath the fork.`,
              `Handwritten tip line: "Keep the change — Barnaby."`,
            ],
          },
          hiddenClue: `UV INK REVEAL: Flip side stamped by R09's private seal: "One fewer branch means fewer memories leaking into my quiet life."`,
          redactionText: `WITNESS FLAG: ${name} (R09) REFUSED ALIBI VERIFICATION`,
          isClassified: true,
        },
      ],
      decisionOptions: [
        {
          key: "frame_r09",
          label: "Pin the Warrant on Your Smug R09 Self",
          summary: "File the UV ash & seal match directly against R09 and clear your own name.",
          consequence: `Warrant transferred to ${name} (R09). Your other selves are quietly terrified of how coldly you handled this — and R09 will definitely bring it up at Thanksgiving.`,
          worldImpactTag: "FRAMED_R09",
        },
        {
          key: "confess_self",
          label: "Confess to Eliminating Your Own Branch",
          summary: "Sign the confession in your own ink to protect the other versions of you.",
          consequence: `You signed a full confession for the murder of ${name} (R06). Watson refused to lock your cell and instead filed you under "Suspiciously Self-Sacrificing."`,
          worldImpactTag: "SELF_CONFESSION",
        },
        {
          key: "burn_case_004",
          label: "Burn the Autopsy & Pretend R06 Never Existed",
          summary: "Incinerate all three exhibits before anyone at the Department notices.",
          consequence: `Case 004 reduced to ash in the brass ashtray. The room smells faintly of burnt paper — and Uncle Barnaby winked at you from the hallway.`,
          worldImpactTag: "BURNED_SELF_FILE",
        },
      ],
    },
    {
      id: `personal-case-005-${subject.id}`,
      code: "CASE-005",
      title: "The Impostor Wearing Your Life",
      subtitle: "Identity Bleed Audit · One of Your Memories Isn't Yours",
      classification: "PERSONAL — IDENTITY BREACH",
      priority: "HIGH",
      summary: `Department biometrics detected two active subjects living inside R01 ${name}. An alternate self has been quietly taking shifts inside your real life.`,
      openingBrief: `Review the three anomalies logged around ${city} this week. One childhood memory in your dossier was planted by an alternate trying to swap places with you permanently.`,
      connectedRealities: ["R01", "R02", "R14"],
      evidence: [
        {
          id: "self-ev-5a",
          code: "SELF-5A",
          title: `Two Coffee Receipts, Four Minutes Apart`,
          evidenceType: "TIMELINE LOG",
          realityCode: "R01",
          summary: `Two receipts purchased in ${city} on Wednesday morning — four minutes apart, nine miles away from each other — both signed in ${name}'s unmistakable handwriting.`,
          inspectableDetails: {
            issuer: "R01 Civic Telemetry",
            dateStamped: "Wednesday, 08:14 AM & 08:18 AM",
            inkAnalysis: "Identical pressure curve on both signatures.",
            annotations: [
              `Barista at the second shop noted you seemed "strangely relieved that you had never made ${decision.slice(0, 45)}."`,
            ],
          },
          hiddenClue: `UV INK REVEAL: Second receipt shows a faint R14 broker watermark — someone leased Tuesday and Wednesday mornings inside your actual body.`,
          redactionText: null,
          isClassified: false,
        },
        {
          id: "self-ev-5b",
          code: "SELF-5B",
          title: "The Planted Childhood Memory Card",
          evidenceType: "MEMORY AUDIT",
          realityCode: "R02",
          summary: `Your intake scan shows a crisp memory of owning a yellow bicycle at age nine and scraping your knee near ${city} — except your family archive confirms you never owned a bicycle.`,
          inspectableDetails: {
            issuer: "Cognitive Continuity Desk",
            dateStamped: "Cycle 418",
            inkAnalysis: "Memory timestamp written in borrowed graphite.",
            annotations: [
              `Memory sits directly beside your real regret ("${regret.slice(0, 60)}").`,
              `If left unremoved, the impostor's memories will overwrite your baseline within 72 hours.`,
            ],
          },
          hiddenClue: `UV INK REVEAL: Hidden underneath the card: "Keep the bicycle memory — I traded it so you'd finally stop regretting ${regret.slice(0, 45)}."`,
          redactionText: "SOURCE: UNDOCUMENTED SWAP IN PROGRESS",
          isClassified: true,
        },
        {
          id: "self-ev-5c",
          code: "SELF-5C",
          title: "Bathroom Mirror Latency Report",
          evidenceType: "OPTICAL SCAN",
          realityCode: "R14",
          summary: `Optical sensor recorded your bathroom mirror reflection blinking 0.4 seconds AFTER you did on Thursday morning, then smiling slightly when you looked away.`,
          inspectableDetails: {
            issuer: "Annex Optics Division",
            dateStamped: "Thursday, 07:09 AM",
            inkAnalysis: "Silver-halide contact strip.",
            annotations: [
              `Reflection mouthed three words before syncing back up: "My turn next."`,
            ],
          },
          hiddenClue: `UV INK REVEAL: Frame 14 confirms the reflection is wearing a coat you threw away three years ago.`,
          redactionText: null,
          isClassified: true,
        },
      ],
      decisionOptions: [
        {
          key: "expel_impostor",
          label: "Expel the Impostor & Lock R01 Permanently",
          summary: "Strip out the planted yellow-bicycle memory and seal your body to R01 only.",
          consequence: `The mirror synced instantly. The yellow-bicycle memory vanished — though for the rest of the evening you couldn't shake the feeling you just evicted the happier half of yourself.`,
          worldImpactTag: "IMPOSTOR_EXPELLED",
        },
        {
          key: "timeshare_mondays",
          label: "Strike a Time-Share Deal (Give Them Mondays & Tuesdays)",
          summary: "Let your alternate self handle your worst workdays in exchange for full transparency.",
          consequence: `Contract signed and notarized in the Backroom. Your alternate self now handles Mondays and Tuesdays — though they already rearranged your desk and answered three emails way too honestly.`,
          worldImpactTag: "BODY_TIMESHARE",
        },
        {
          key: "admit_impostor",
          label: "Admit You Might Actually Be the Impostor",
          summary: "Refuse to evict anyone and file a formal doubt over whether R01 was ever yours.",
          consequence: `Watson stared silently over his spectacles for twelve full seconds before stamping your file "SELF-AWARE ANOMALY." Every alternate at dinner now treats you with eerie respect.`,
          worldImpactTag: "ADMITTED_IMPOSTOR",
        },
      ],
    },
    {
      id: `personal-case-006-${subject.id}`,
      code: "CASE-006",
      title: "The Thanksgiving That Happened Six Times",
      subtitle: "Temporal Dining Loop · Why Is There One Fewer Chair Each Photo?",
      classification: "PERSONAL — TEMPORAL LOOP",
      priority: "URGENT",
      summary: `Six Polaroids of tonight's exact Thanksgiving dinner were found sealed inside Vault Drawer 02 — dated 1994, 2003, 2011, 2019, 2024, and tomorrow. Each photo shows one fewer version of ${name}, while Uncle Barnaby hasn't aged a day.`,
      openingBrief: `Tonight is Dinner #6. Examine the Polaroids, Uncle Barnaby's stopped wristwatch, and the hidden place card underneath the tablecloth before dessert is served.`,
      connectedRealities: ["R01", "R18", "R19"],
      evidence: [
        {
          id: "self-ev-6a",
          code: "SELF-6A",
          title: "Six Dated Thanksgiving Polaroids",
          evidenceType: "PHOTOGRAPH SET",
          realityCode: "R19",
          summary: `Six glossy photographs showing ${name} seated around the exact same mahogany dining table in 1994, 2003, 2011, 2019, 2024, and tomorrow's date.`,
          inspectableDetails: {
            issuer: "Vault Drawer 02",
            dateStamped: "1994 – Tomorrow",
            inkAnalysis: "Instant emulsion aged accurately across 32 years.",
            annotations: [
              `Photo 1 (1994): Six versions of ${name} smiling.`,
              `Photo 6 (Tomorrow): One empty chair and a half-eaten slice of pie.`,
            ],
          },
          hiddenClue: `UV INK REVEAL: Scratched across the back of Photo 6 — "Every Thanksgiving, whichever version of ${name} stops believing they are real disappears before coffee."`,
          redactionText: "NEXT REMOVAL SCHEDULED: TONIGHT AT 08:47 PM",
          isClassified: true,
        },
        {
          id: "self-ev-6b",
          code: "SELF-6B",
          title: "Uncle Barnaby's Stopped Wristwatch",
          evidenceType: "PHYSICAL ARTIFACT",
          realityCode: "R18",
          summary: `In all six photographs spanning thirty-two years, Uncle Barnaby wears the exact same brass wristwatch frozen at 8:47 PM — and he looks the exact same age.`,
          inspectableDetails: {
            issuer: "Evidence Locker B",
            dateStamped: "08:47 PM (Frozen)",
            inkAnalysis: "Case back engraved with initials 'B.V.'",
            annotations: [
              `The second hand does not tick — it twitches backward whenever someone brags at the table.`,
            ],
          },
          hiddenClue: `UV INK REVEAL: Inside the watch lid — "Barnaby is not your uncle. He is the only version of ${name} who survived Dinner #1 in 1994."`,
          redactionText: "RELATIONSHIP STATUS: UNVERIFIED",
          isClassified: true,
        },
        {
          id: "self-ev-6c",
          code: "SELF-6C",
          title: "The Seventh Place Card Under the Table",
          evidenceType: "CALLIGRAPHY CARD",
          realityCode: "R01",
          summary: `Found face-down beneath the tablecloth beside a seventh pair of empty shoes. Gold lettering spells a slightly different version of ${name}'s name.`,
          inspectableDetails: {
            issuer: "Unattributed",
            dateStamped: "Tonight",
            inkAnalysis: "Fresh ink — still slightly damp.",
            annotations: [
              `On the back, a seating chart showing YOU seated at the head of the table — crossed out and moved to the folding chair.`,
            ],
          },
          hiddenClue: `UV INK REVEAL: Written in tiny neat letters: "If you flip the table before 8:47 PM, all of us keep our chairs."`,
          redactionText: null,
          isClassified: false,
        },
      ],
      decisionOptions: [
        {
          key: "flip_the_table",
          label: "Flip the Dining Table & Break the Loop Tonight",
          summary: "Refuse to play Dinner #6 and shatter the 1994 loop so every branch survives.",
          consequence: `You flipped the mahogany table at 8:46 PM. Porcelain flew everywhere, Barnaby's wristwatch finally ticked forward to 8:48, and every version of you (including the animals) kept their seat.`,
          worldImpactTag: "BROKE_THANKSGIVING_LOOP",
        },
        {
          key: "confront_barnaby_1994",
          label: "Expose Uncle Barnaby as the Survivor of 1994",
          summary: "Put the engraved watch on the table and force Barnaby to explain who he really is.",
          consequence: `Silence fell over the entire dining room. Barnaby slowly took off his monocle, smiled sadly, and said: "Took you six Thanksgivings to recognize your own eyes, kid."`,
          worldImpactTag: "EXPOSED_BARNABY",
        },
        {
          key: "claim_last_chair",
          label: "Stay Seated & Claim the Final Chair for Yourself",
          summary: "Let the loop finish so only R01 remains standing after dessert.",
          consequence: `At 8:47 PM the candles dimmed one by one. You kept the final chair — and woke up with five new memories you don't quite remember earning.`,
          worldImpactTag: "CLAIMED_FINAL_CHAIR",
        },
      ],
    },
  ];
}
