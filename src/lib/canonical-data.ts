export interface SeedReality {
  code: string;
  orderIndex: number;
  name: string;
  tagline: string;
  atmosphereTheme: string;
  paletteAccent: string;
  lightingMood: string;
  architectureStyle: string;
  soundProfile: string;
  description: string;
  rules: string[];
  population: string;
  history: string;
  knownAnomalies: { id: string; title: string; detail: string; incidentCode?: string }[];
  accessStatus: "ACCESSIBLE" | "RESTRICTED" | "LOCKED";
  restrictionReason?: string;
  globalState: string;
  depthTier: number;
}

export const CANONICAL_REALITIES: SeedReality[] = [
  {
    code: "R01",
    orderIndex: 1,
    name: "The Original",
    tagline: "Your anchor reality. Familiar—except at the margins.",
    atmosphereTheme: "amber-dusk",
    paletteAccent: "#D6A568",
    lightingMood: "Warm tungsten dusk over wet cobblestones",
    architectureStyle: "Late-century civic stone and glass towers",
    soundProfile: "distant-rain-clockwork",
    description:
      "Baseline earth as documented by the Department. Every subject enters the registry anchored to R01, though archivists quietly note three minor historical discrepancies since 1994.",
    rules: [
      "Time flows linearly and resists local revision.",
      "Double-occupancy by an alternate self induces acute deja vu within 40 meters.",
      "Departmental stationery retains ink from R01 even when carried across borders.",
    ],
    population: "8.14 Billion",
    history:
      "Designated Prime Anchor in 1947 after the First Meridian Survey. Serves as the control ledger against which all divergent timelines are calibrated.",
    knownAnomalies: [
      {
        id: "ANOM-R01-A",
        title: "Duplicate Civic Registry Stamp",
        detail: "Birth certificates issued on Tuesdays occasionally bear a faint watermark from R19.",
      },
      {
        id: "ANOM-R01-B",
        title: "The Unbuilt Subway Platform",
        detail: "Commuters report stepping off trains onto an unmarked brass-lit platform that vanishes on the next pass.",
      },
    ],
    accessStatus: "ACCESSIBLE",
    globalState: "STABLE — MINOR DRIFT",
    depthTier: 1,
  },
  {
    code: "R02",
    orderIndex: 2,
    name: "The Unchosen",
    tagline: "Built entirely from the forks you walked away from.",
    atmosphereTheme: "mahogany-sepia",
    paletteAccent: "#C98A55",
    lightingMood: "Low amber study lamps and autumn fog",
    architectureStyle: "Grand brick universities, quiet coastal studios, brass stations",
    soundProfile: "fireplace-typewriter",
    description:
      "A densely inhabited parallel where major life crossroads tipped the opposite way. The sky holds a permanent late-October clarity, and streets smell faintly of rain and cedar.",
    rules: [
      "Subjects experience involuntary recall of conversations they never actually had.",
      "Letters written in R02 occasionally arrive in R01 pockets with blurred postmarks.",
      "No one in R02 admits to regretting the alternate path—until questioned directly.",
    ],
    population: "7.92 Billion",
    history:
      "First mapped in 1962 when a Departmental clerk discovered his own retirement speech filed in an adjacent cabinet.",
    knownAnomalies: [
      {
        id: "ANOM-R02-A",
        title: "Cross-Ledger Death Notice",
        detail: "Arthur Vance is buried in R02's Northgate Cemetery yet still signs payroll ledgers downtown.",
        incidentCode: "INC-001",
      },
    ],
    accessStatus: "ACCESSIBLE",
    globalState: "ACTIVE OBSERVATION",
    depthTier: 1,
  },
  {
    code: "R03",
    orderIndex: 3,
    name: "The Forgotten",
    tagline: "Where everything humanity stopped remembering settles like dust.",
    atmosphereTheme: "slate-violet",
    paletteAccent: "#8B7AA8",
    lightingMood: "Silver overcast twilight with dim gas lanterns",
    architectureStyle: "Half-erased libraries, sunken amphitheaters, unmarked facades",
    soundProfile: "hollow-wind-chimes",
    description:
      "A hushed metropolis of faded signage and unnamed streets. Anything forgotten by three consecutive generations in R01 drifts here intact—including people.",
    rules: [
      "Unwritten facts fade from visitor memory within six hours unless inked in archival ledger stock.",
      "Mirrors reflect how you looked five years ago.",
      "Photographs taken here lose names from their captions first.",
    ],
    population: "Unknown (Estimated 1.4 Billion)",
    history:
      "Uncovered when an entire 1978 census ledger vanished from R01 archives and reappeared verbatim inside R03's Central Depository.",
    knownAnomalies: [
      {
        id: "ANOM-R03-A",
        title: "The Unassigned Dossier Shelf",
        detail: "Row 14 contains active subject files dated decades before the subjects were born.",
        incidentCode: "INC-002",
      },
    ],
    accessStatus: "ACCESSIBLE",
    globalState: "ELEVATED MEMORY BLEED",
    depthTier: 1,
  },
  {
    code: "R04",
    orderIndex: 4,
    name: "The Immortal",
    tagline: "Aging ceased in 1921. Nobody remembers what urgency felt like.",
    atmosphereTheme: "gilded-ivory",
    paletteAccent: "#D8B46A",
    lightingMood: "Perpetual golden noon filtered through marble colonnades",
    architectureStyle: "Monumental limestone sanctuaries and cantilevered gardens",
    soundProfile: "cello-harmonics",
    description:
      "A slow, opulent civilization where biological senescence ended a century ago. Centuries-old rivalries play out through architecture, etiquette, and quiet sabotage.",
    rules: [
      "Clocks do not display seconds; impatience is legally classified as a civic disturbance.",
      "Deaths are rare enough that every fatality triggers a continental tribunal.",
      "Visitors from mortal realities age normally while inside R04.",
    ],
    population: "11.6 Billion",
    history:
      "Diverged after the Geneva Cellular Accord of 1921. Its archives preserve firsthand witnesses of events R01 treats as myth.",
    knownAnomalies: [
      {
        id: "ANOM-R04-A",
        title: "The Second Death Certificate",
        detail: "A mortal death certificate for Arthur Vance appeared in an immortal probate court.",
        incidentCode: "INC-001",
      },
    ],
    accessStatus: "ACCESSIBLE",
    globalState: "STABLE",
    depthTier: 1,
  },
  {
    code: "R05",
    orderIndex: 5,
    name: "The Reversed",
    tagline: "Consequence arrives first; the choice comes later.",
    atmosphereTheme: "copper-teal",
    paletteAccent: "#5FA3A0",
    lightingMood: "Inverted twilight—shadows lean toward the lamps",
    architectureStyle: "Symmetrical brass observatories and mirrored canals",
    soundProfile: "reversed-piano-pulse",
    description:
      "A disorienting reality where cause and effect run counter-clockwise at the institutional level: apologies precede insults, ruins slowly assemble into towers.",
    rules: [
      "Read every contract from the final clause upward.",
      "Compass needles point toward the observer's oldest regret.",
      "Spoken promises create immediate physical echoes before completion.",
    ],
    population: "6.3 Billion",
    history:
      "Charted by Inspector H. Mirella in 1984—though her final report arrived at headquarters three weeks before she departed.",
    knownAnomalies: [
      {
        id: "ANOM-R05-A",
        title: "Pre-Dated Archival Ink",
        detail: "Signatures dried in R05 test chemically older than the paper they rest upon.",
      },
    ],
    accessStatus: "ACCESSIBLE",
    globalState: "CAUSAL SHEAR",
    depthTier: 2,
  },
  {
    code: "R06",
    orderIndex: 6,
    name: "The Silent",
    tagline: "Spoken language failed in 1953. Everything important is written.",
    atmosphereTheme: "charcoal-ash",
    paletteAccent: "#9A958C",
    lightingMood: "Crisp lantern glow cutting through hushed snowfall",
    architectureStyle: "Felt-lined halls, chalk plazas, paper-lantern alleys",
    soundProfile: "sub-bass-hush",
    description:
      "A sound-damped world where human speech carries no meaning past three paces. Citizens communicate through rapid shorthand cards, bell codes, and luminous wall scripts.",
    rules: [
      "Audible voices degrade into soft static; written notes remain razor-clear.",
      "Every building maintains an entry ledger where visitors must sign their intent.",
      "Whispers carried out of R06 sometimes surface as radio interference in R01.",
    ],
    population: "5.8 Billion",
    history:
      "Entered the Quiet after the Acoustic Collapse of '53. Paradoxically houses the multiverse's most candid written confessions.",
    knownAnomalies: [
      {
        id: "ANOM-R06-A",
        title: "The Speaking Telegraph",
        detail: "An unplugged brass key in Station 6 taps out subject registry codes every midnight.",
      },
    ],
    accessStatus: "ACCESSIBLE",
    globalState: "HUSHED",
    depthTier: 2,
  },
  {
    code: "R07",
    orderIndex: 7,
    name: "The Lost Century",
    tagline: "The years between 1900 and 2000 never happened here.",
    atmosphereTheme: "brass-verdigris",
    paletteAccent: "#B28A55",
    lightingMood: "Gaslight haze pierced by early arc-lamp towers",
    architectureStyle: "Pneumatic Victorian ironwork fused with analog computation halls",
    soundProfile: "steam-brass-gears",
    description:
      "A timeline that leapt straight from late-19th-century empires into speculative glass-tube cybernetics, skipping two world wars and the digital internet completely.",
    rules: [
      "Information moves via pneumatic brass canisters and wax-sealed punch cards.",
      "The Department maintains an embassy openly here under the title 'Bureau of Meridians'.",
      "Modern electronics draw curious crowds and rapid confiscation.",
    ],
    population: "4.9 Billion",
    history:
      "Discovered during the 1971 Valve Survey. Its pneumatic mail system accidentally links to D.O.O.L. sub-basement chute #9.",
    knownAnomalies: [
      {
        id: "ANOM-R07-A",
        title: "1899 Dossier Punch Card",
        detail: "A brass punch card stamped 1899 lists modern subject identifiers.",
      },
    ],
    accessStatus: "ACCESSIBLE",
    globalState: "ACTIVE EMBASSY",
    depthTier: 2,
  },
  {
    code: "R08",
    orderIndex: 8,
    name: "The Empty Earth",
    tagline: "Every city stands intact. Not a single citizen remains.",
    atmosphereTheme: "ochre-dust",
    paletteAccent: "#C29B61",
    lightingMood: "Pale bleached sunlight across quiet avenues and swaying curtains",
    architectureStyle: "Unfinished meals, idling streetlamps, intact glass towers reclaimed by ivy",
    soundProfile: "wind-through-wires",
    description:
      "A hauntingly preserved Earth emptied in a single undocumented afternoon. Streetlights still cycle on automated grids, and coffee cups still sit warm inside one downtown archive.",
    rules: [
      "Footsteps echo twice—once yours, once half a beat delayed.",
      "Automated transit runs on schedule for zero passengers.",
      "Anything moved in R08 is mysteriously returned to its original spot by dawn.",
    ],
    population: "0 (Verified)",
    history:
      "Evacuation Event Zero remains sealed at Director level. Field agents use R08 as a dead-drop corridor—until signals began broadcasting from its central tower.",
    knownAnomalies: [
      {
        id: "ANOM-R08-A",
        title: "Broadcast From Empty Tower 4",
        detail: "A repeating carrier wave transmits missing subject registry numbers toward R12.",
        incidentCode: "INC-002",
      },
    ],
    accessStatus: "ACCESSIBLE",
    globalState: "ANOMALY SURGE",
    depthTier: 2,
  },
  {
    code: "R09",
    orderIndex: 9,
    name: "The Perfect Life",
    tagline: "Everything you ever wished for—and the quiet price behind the glass.",
    atmosphereTheme: "champagne-rose",
    paletteAccent: "#DFB27C",
    lightingMood: "Soft honeyed daylight with suspiciously cloudless skies",
    architectureStyle: "Sunlit terraces, spotless avenues, warm wood-and-glass pavilions",
    soundProfile: "warm-vinyl-hum",
    description:
      "A disarmingly idyllic reality engineered around personal fulfillment. Every alternate self here appears thriving, calm, and beloved—yet none can remember what happened last winter.",
    rules: [
      "Minor inconveniences self-correct before anyone notices.",
      "Asking an inhabitant about loss causes them to change the subject with identical phrasing.",
      "Prolonged visits create strong reluctance to return to R01.",
    ],
    population: "7.4 Billion",
    history:
      "Flagged by Continuity Checkers in 2011 after three field investigators refused extraction and filed identical resignation letters.",
    knownAnomalies: [
      {
        id: "ANOM-R09-A",
        title: "The Unsmiling Reflection",
        detail: "Windowpanes reflect exhaustion on faces that are smiling openly in the street.",
      },
    ],
    accessStatus: "ACCESSIBLE",
    globalState: "MONITORED",
    depthTier: 1,
  },
  {
    code: "R10",
    orderIndex: 10,
    name: "The Collapse",
    tagline: "The grid failed, the towers cracked, and the survivors kept the archives.",
    atmosphereTheme: "ember-rust",
    paletteAccent: "#B34B36",
    lightingMood: "Smoky crimson horizon lit by salvage floodlights",
    architectureStyle: "Reinforced concrete bunkers, rooftop gardens, scavenged radio masts",
    soundProfile: "distant-thunder-radio",
    description:
      "A harsh, resilient timeline after cascading systemic collapse. Yet amid the rubble, makeshift guilds protect paper libraries as fiercely as water.",
    rules: [
      "Paper records are currency; digital memory decays rapidly from ambient solar storms.",
      "Alternate selves here are pragmatic, guarded, and extraordinarily observant.",
      "Department beacons must be manually triangulated to exit cleanly.",
    ],
    population: "1.1 Billion",
    history:
      "Diverged during the Cascade Autumn. Supplied the Department with its most durable field-case binding method.",
    knownAnomalies: [
      {
        id: "ANOM-R10-A",
        title: "Intact Department Seal",
        detail: "Beneath Sector 9 rubble sits an undamaged obsidian vault door bearing the D.O.O.L. mark.",
      },
    ],
    accessStatus: "ACCESSIBLE",
    globalState: "VOLATILE",
    depthTier: 2,
  },
  {
    code: "R11",
    orderIndex: 11,
    name: "The Double",
    tagline: "Every citizen shares the city with their own mirror twin.",
    atmosphereTheme: "indigo-brass",
    paletteAccent: "#7A89B8",
    lightingMood: "Twin-lamp reflections across black rain-slick granite",
    architectureStyle: "Paired symmetrical boulevards and split-level apartment courts",
    soundProfile: "dual-metronome",
    description:
      "A reality where bifurcation occurred internally: two instances of each person coexist, splitting work, homes, and loyalties under strict municipal pairing laws.",
    rules: [
      "Pairs must never occupy the same courtroom or ballot booth.",
      "Identity fraud is the highest felony—and the most common secret.",
      "Visitors are routinely mistaken for an unregistered second half.",
    ],
    population: "15.2 Billion",
    history:
      "Resulted from the 1938 Symmetry Folding. Provides crucial forensic benchmarks for identity-bleed cases.",
    knownAnomalies: [
      {
        id: "ANOM-R11-A",
        title: "Triplicate Witness Testimony",
        detail: "A single witness signed sworn statements in two districts at the exact same minute.",
        incidentCode: "INC-001",
      },
    ],
    accessStatus: "ACCESSIBLE",
    globalState: "CONTESTED",
    depthTier: 2,
  },
  {
    code: "R12",
    orderIndex: 12,
    name: "The Missing",
    tagline: "The waiting room for people who vanished from every other census.",
    atmosphereTheme: "midnight-teal",
    paletteAccent: "#4E8D88",
    lightingMood: "Blue station lamps over misted platforms and brass departure boards",
    architectureStyle: "Endless railway concourses, fog-bound piers, numbered boarding houses",
    soundProfile: "station-ambience-chime",
    description:
      "A liminal harbor reality where subjects erased from other registries wash ashore carrying only what was in their pockets the moment they disappeared.",
    rules: [
      "Departure boards list destinations by reality code rather than city name.",
      "No resident can recall the final ten minutes before arriving.",
      "Memory transfer spikes sharply whenever R08 broadcasts.",
    ],
    population: "412,000 (Fluctuating)",
    history:
      "Designated Quarantine Transit Zone in 1979. Currently the epicenter of Case 002 and Global Incident INC-002.",
    knownAnomalies: [
      {
        id: "ANOM-R12-A",
        title: "Memory Residue Ledger",
        detail: "Newly arrived alternates recall birthdays and private regrets belonging to another version.",
        incidentCode: "INC-002",
      },
    ],
    accessStatus: "ACCESSIBLE",
    globalState: "CRITICAL — ACTIVE INCIDENT",
    depthTier: 2,
  },
  {
    code: "R13",
    orderIndex: 13,
    name: "The Dream",
    tagline: "Architecture obeys emotion; hallways stretch when you hesitate.",
    atmosphereTheme: "velvet-plum",
    paletteAccent: "#A66B8B",
    lightingMood: "Warm lantern-lit interiors opening straight onto starfields",
    architectureStyle: "Floating staircases, impossible libraries, sunlit rooms inside rainstorms",
    soundProfile: "glass-harp-drift",
    description:
      "A semi-lucid reality woven from recurring human dream geography. Streets re-route behind your back, yet the people you meet here speak with startling honesty.",
    rules: [
      "Never look at a clock twice in the same minute.",
      "Doors open onto the room you expect least—unless you hold an anchor token.",
      "Secrets spoken in R13 persist as vivid dreams in R01 the following night.",
    ],
    population: "Fluid",
    history:
      "Mapped through voluntary nocturnal instrumentation in 1991. Watson refuses to fly above the third terrace here.",
    knownAnomalies: [
      {
        id: "ANOM-R13-A",
        title: "Recurring Office Corridor",
        detail: "Subjects dream of the D.O.O.L. evidence desk weeks before opening their file.",
      },
    ],
    accessStatus: "ACCESSIBLE",
    globalState: "DRIFTING",
    depthTier: 2,
  },
  {
    code: "R14",
    orderIndex: 14,
    name: "The Borrowed",
    tagline: "Lives are leased, traded, and returned on seven-year terms.",
    atmosphereTheme: "obsidian-gold",
    paletteAccent: "#C89D54",
    lightingMood: "High-contrast theatrical spotlights over nocturnal boulevards",
    architectureStyle: "Art Deco identity exchanges, velvet brokerages, neon-trimmed stone",
    soundProfile: "jazz-noir-rain",
    description:
      "A sleek, nocturnal world where biographies are transferable assets managed by licensed Life Exchanges. Everyone wears somebody else's history with practiced poise.",
    rules: [
      "Never sign a hospitality ledger without checking the lease clause.",
      "Original memories are held in escrow until contract expiration.",
      "Counterfeit identities carry faint ink stains on the left thumb.",
    ],
    population: "8.8 Billion (3.1 Billion Active Leases)",
    history:
      "Entered Department watchlists when leased biographies began leaking across dimensional borders into R02 and R12.",
    knownAnomalies: [
      {
        id: "ANOM-R14-A",
        title: "Unreturned Subject Lease",
        detail: "Brokerage Vault 7 holds a lease referencing a subject registered in R01.",
        incidentCode: "INC-002",
      },
    ],
    accessStatus: "ACCESSIBLE",
    globalState: "WATCHLIST",
    depthTier: 2,
  },
  {
    code: "R15",
    orderIndex: 15,
    name: "The Forgotten Future",
    tagline: "The 2050 that 1968 promised—rusted, luminous, and abandoned mid-flight.",
    atmosphereTheme: "cobalt-amber",
    paletteAccent: "#5F8BB8",
    lightingMood: "Sodium-gold skyways above deep cobalt fog",
    architectureStyle: "Monorail spires, geodesic domes, analog chrome terminals",
    soundProfile: "synth-reel-hum",
    description:
      "A breathtaking retro-future that achieved orbital transit and sky-cities decades early, then stalled when its central predictive engine stopped issuing forecasts.",
    rules: [
      "Tape reels still play forecasts for years that never arrived.",
      "Sky-bridges connect neighborhoods suspended half a mile above the old streets.",
      "Archive terminals accept D.O.O.L. subject codes as legacy operator keys.",
    ],
    population: "6.1 Billion",
    history:
      "Preserved as a cautionary record of over-indexed prediction. Its main oracle once predicted the founding of D.O.O.L. down to the minute.",
    knownAnomalies: [
      {
        id: "ANOM-R15-A",
        title: "Stopped Oracle Tape #404",
        detail: "The final printout stops mid-sentence on the exact date of your registration.",
      },
    ],
    accessStatus: "ACCESSIBLE",
    globalState: "STALLED",
    depthTier: 2,
  },
  {
    code: "R16",
    orderIndex: 16,
    name: "The Infinite City",
    tagline: "There is no countryside, no ocean—only wards stacked into the clouds.",
    atmosphereTheme: "bronze-nocturne",
    paletteAccent: "#B87C4C",
    lightingMood: "Endless tiers of amber windows fading into nocturnal mist",
    architectureStyle: "Vertical stone-and-steel arcologies, sky-funiculars, endless archive alleys",
    soundProfile: "city-rail-distant",
    description:
      "A planet-spanning metropolis where neighborhoods differ by altitude rather than latitude. Rumors insist the Department's true headquarters occupies Sub-Ward Zero.",
    rules: [
      "Never descend below Level -12 without a brass meridian spool.",
      "Every address exists twice: once in the Upper Directory and once in the Under-Ledger.",
      "Street maps are valid for 48 hours before new bridges alter the routes.",
    ],
    population: "94 Billion (Estimated)",
    history:
      "Continuous urban expansion since 1780. Houses the largest black-market brokerage of cross-reality artifacts.",
    knownAnomalies: [
      {
        id: "ANOM-R16-A",
        title: "The Endless Filing Shaft",
        detail: "A dumbwaiter in Ward 88 delivers stamped D.O.O.L. envelopes from an unmapped floor.",
      },
    ],
    accessStatus: "ACCESSIBLE",
    globalState: "DENSE TRAFFIC",
    depthTier: 2,
  },
  {
    code: "R17",
    orderIndex: 17,
    name: "The Last Human",
    tagline: "One lighthouse, one archive keeper, and seven billion recorded voices.",
    atmosphereTheme: "storm-silver",
    paletteAccent: "#8DA1A8",
    lightingMood: "Cold ocean stormlight swept by a single warm brass beacon",
    architectureStyle: "Cliffside granite observatory packed with magnetic tape vaults",
    soundProfile: "ocean-storm-beacon",
    description:
      "A wind-swept coastal earth inhabited by a single verified human archivist tending a vast lighthouse library of preserved voices from every other timeline.",
    rules: [
      "Only one visitor may enter the beacon gallery at a time.",
      "The Keeper recognizes every subject by their cadence before seeing their name.",
      "No recording may be removed—only listened to and remembered.",
    ],
    population: "1",
    history:
      "Discovered in 2004 via an unscheduled shortwave transmission. The Keeper claims they are waiting for a specific file to be returned.",
    knownAnomalies: [
      {
        id: "ANOM-R17-A",
        title: "The Unplayed Reel",
        detail: "Shelf 00 holds a wax-sealed reel labeled with your original reality anchor.",
      },
    ],
    accessStatus: "RESTRICTED",
    restrictionReason: "Requires Active Investigation Clearance (Inspect Case 001 or Case 002 evidence to stabilize transit).",
    globalState: "SOLITARY SIGNAL",
    depthTier: 3,
  },
  {
    code: "R18",
    orderIndex: 18,
    name: "The Dead Timeline",
    tagline: "A branch officially pruned in 1989—yet footprints still appear in the frost.",
    atmosphereTheme: "ash-crimson",
    paletteAccent: "#8F3937",
    lightingMood: "Dim red eclipse glow over frozen glass plains",
    architectureStyle: "Crystallized ruins, shattered transit arches, frozen clocks",
    soundProfile: "ice-creak-static",
    description:
      "A collapsed reality declared uninhabitable after a catastrophic continuity rupture. Instruments insist nothing survives here, yet unauthorized files still bear R18 ink.",
    rules: [
      "Transit windows last no longer than 11 minutes.",
      "Do not follow silhouettes that do not cast shadows.",
      "Any object retrieved from R18 must be quarantined inside lead-lined folios.",
    ],
    population: "0 (Disputed)",
    history:
      "Sealed after Operation Meridian Fall. One of your five alternate selves may still have a trace signature buried in its static.",
    knownAnomalies: [
      {
        id: "ANOM-R18-A",
        title: "Living Ink Signature",
        detail: "Fresh departmental ink dated today appeared on a ledger frozen since 1989.",
        incidentCode: "INC-003",
      },
    ],
    accessStatus: "RESTRICTED",
    restrictionReason: "Quarantine Protocol Active — Clearance granted after resolving or advancing Case 002.",
    globalState: "QUARANTINED",
    depthTier: 3,
  },
  {
    code: "R19",
    orderIndex: 19,
    name: "The Observation",
    tagline: "The panopticon floor where every other reality is watched—and indexed.",
    atmosphereTheme: "obsidian-crimson",
    paletteAccent: "#9E2A2B",
    lightingMood: "Cathedral shafts of warm light piercing towering black filing stacks",
    architectureStyle: "Infinite archival balconies, brass lenses, pneumatic tube cathedrals",
    soundProfile: "deep-archive-tick",
    description:
      "The liminal administrative plane from which the Department of Other Lives operates—or perhaps where something older than the Department watches us all.",
    rules: [
      "Every subject has a drawer here—even those who never opened the Evidence Book.",
      "Never read the last page of your own drawer without Watson present.",
      "Staff badges older than 1947 have no names printed on them.",
    ],
    population: "Classified",
    history:
      "Officially listed as 'Departmental Annex'. Unofficially, Case 003 suggests your file originated here long before your birth.",
    knownAnomalies: [
      {
        id: "ANOM-R19-A",
        title: "Pre-Birth Filing Stamp",
        detail: "Intake Form 000-Z bears a signature Watson instantly recognizes and refuses to name.",
        incidentCode: "INC-003",
      },
    ],
    accessStatus: "RESTRICTED",
    restrictionReason: "Director-Level Annex — Accessible via Case 003 evidence calibration.",
    globalState: "WATCHING",
    depthTier: 3,
  },
  {
    code: "R20",
    orderIndex: 20,
    name: "The Restricted",
    tagline: "REDACTED BY ORDER OF THE FIRST DIRECTOR. DO NOT ATTEMPT TRANSIT.",
    atmosphereTheme: "void-burgundy",
    paletteAccent: "#792B29",
    lightingMood: "Near-total blackness interrupted only by pulsing burgundy seal fractures",
    architectureStyle: "[REDACTED — STRUCTURAL RECORDS EXPUNGED]",
    soundProfile: "void-heartbeat",
    description:
      "The twentieth coordinate exists in every Department ledger, yet all survey notes have been blacked out. Only shared cross-subject convergence can fracture its seal.",
    rules: [
      "Unauthorized transit attempts automatically log an Incident Alert.",
      "Mentioning R20 aloud causes nearby lamps to dim.",
      "Watson's ledger skips directly from R19 to the back cover.",
    ],
    population: "[REDACTED]",
    history:
      "All historical entries purged in Cycle 001. Rumored to be the origin point of the Evidence Book itself.",
    knownAnomalies: [
      {
        id: "ANOM-R20-A",
        title: "The Unopened Meridian",
        detail: "Global convergence across INC-001, INC-002, and INC-003 indicates R20 is no longer dormant.",
        incidentCode: "INC-003",
      },
    ],
    accessStatus: "LOCKED",
    restrictionReason: "SEALED BY FIRST DIRECTOR — Requires Multiverse Convergence (Global Incident progress + Case 003).",
    globalState: "SEALED — FRACTURING",
    depthTier: 4,
  },
];

export const REALITY_CONNECTIONS_SEED: {
  from: string;
  to: string;
  connectionType: string;
  stability: string;
  note: string;
}[] = [
  { from: "R01", to: "R02", connectionType: "FORK_BRIDGE", stability: "HIGH", note: "Primary divergence corridor." },
  { from: "R01", to: "R03", connectionType: "MEMORY_DRIFT", stability: "MEDIUM", note: "Unrecorded artifacts slip nightly." },
  { from: "R01", to: "R04", connectionType: "MERIDIAN_GATE", stability: "HIGH", note: "Diplomatic archive exchange." },
  { from: "R01", to: "R09", connectionType: "ASPIRATION_FOLD", stability: "HIGH", note: "Heavy subject resonance." },
  { from: "R02", to: "R04", connectionType: "PROBATE_BLEED", stability: "UNSTABLE", note: "Case 001 duplicate death record vector." },
  { from: "R02", to: "R11", connectionType: "MIRROR_SLIP", stability: "MEDIUM", note: "Paired identity overlap." },
  { from: "R03", to: "R08", connectionType: "EMPTY_ECHO", stability: "LOW", note: "Broadcast residue crosses here." },
  { from: "R03", to: "R12", connectionType: "TRANSIT_LINE", stability: "MEDIUM", note: "Erased citizens arrive at Platform 12." },
  { from: "R05", to: "R07", connectionType: "CHRONO_CHUTE", stability: "MEDIUM", note: "Pneumatic mail arrives pre-dated." },
  { from: "R06", to: "R13", connectionType: "HUSH_CORRIDOR", stability: "MEDIUM", note: "Unspoken thoughts surface in R13." },
  { from: "R08", to: "R12", connectionType: "SIGNAL_CONDUIT", stability: "CRITICAL", note: "INC-002 carrier wave link." },
  { from: "R09", to: "R14", connectionType: "LEASE_BROKER", stability: "MEDIUM", note: "Perfected biographies traded." },
  { from: "R10", to: "R16", connectionType: "SALVAGE_SHAFT", stability: "LOW", note: "Sub-Ward smuggling tunnel." },
  { from: "R12", to: "R14", connectionType: "ESCROW_LEAK", stability: "UNSTABLE", note: "Missing memories sold in Vault 7." },
  { from: "R15", to: "R16", connectionType: "SKY_RAIL", stability: "MEDIUM", note: "Legacy oracle conduit." },
  { from: "R16", to: "R19", connectionType: "ARCHIVE_ELEVATOR", stability: "RESTRICTED", note: "Sub-Ward Zero lift." },
  { from: "R17", to: "R18", connectionType: "BEACON_ECHO", stability: "FRAGILE", note: "Shortwave trace through frost." },
  { from: "R18", to: "R19", connectionType: "PRUNED_SEAM", stability: "CRITICAL", note: "Source of living ink anomaly." },
  { from: "R19", to: "R20", connectionType: "SEALED_DOOR", stability: "LOCKED", note: "First Director cipher lock." },
];

export const CANONICAL_CASES = [
  {
    code: "CASE-001",
    title: "The Man Who Didn't Die",
    subtitle: "One individual. Two realities. Two death certificates.",
    classification: "CONFIDENTIAL",
    priority: "URGENT",
    summary:
      "Archivist Arthur Vance appears in certified death ledgers in both R02 (The Unchosen) and R04 (The Immortal) — yet eyewitnesses in both realities swear he spoke to them this week.",
    openingBrief:
      "Four conflicting documents landed on the Priority Desk at 03:14. Both death certificates carry legitimate municipal seals, yet one bears the personal counter-signature of a former Department clerk who vanished in 1989. Examine the records, question the witnesses, and decide how the Department should rule on Vance's continuity.",
    connectedRealities: ["R01", "R02", "R04", "R11"],
    decisionOptions: [
      {
        key: "expose-forgery",
        label: "Expose the Cross-Reality Forgery & Flag the 1989 Clerk",
        summary: "Unseal the employee counter-signature and issue a Continuity Warrant across R02 and R04.",
        consequence:
          "Arthur Vance's R04 ledger is frozen, triggering an internal audit that reveals the 1989 clerk's initials match a signature inside Case 003. Global Incident INC-001 escalates with verified forensic proof.",
        worldImpactTag: "AUDIT_TRIGGERED",
      },
      {
        key: "protect-vance",
        label: "Quietly Shelve the Certificates & Protect Vance's Split Life",
        summary: "Seal both death records under Humanitarian Drift so Vance can survive in R02.",
        consequence:
          "Vance secretly sends you a brass transit note referencing R12's missing registry, warming Watson's trust—though the Continuity Checker logs a warning on your Subject File.",
        worldImpactTag: "MERCY_PROTOCOL",
      },
      {
        key: "merge-ledgers",
        label: "Order a Mandatory Continuity Collapse on R04",
        summary: "Declare the R04 death authoritative and revoke Vance's cross-reality transit rights.",
        consequence:
          "R04's Probate Tribunal applauds the enforcement, stabilizing the R02–R04 seam, but R02's witness cuts all contact and warns you not to trust the Director.",
        worldImpactTag: "LEDGER_ENFORCED",
      },
    ],
    evidence: [
      {
        code: "EV-001-A",
        title: "R02 Municipal Death Certificate (#4419-B)",
        evidenceType: "CERTIFICATE",
        realityCode: "R02",
        summary: "Certifies Arthur Vance deceased on October 14 in Northgate Parish, R02.",
        inspectableDetails: {
          issuer: "Northgate Civic Registrar — R02",
          dateStamped: "14 OCT — CYCLE 418",
          inkAnalysis: "Standard iron-gall civic ink, except the bottom margin carries R04 gold dust.",
          annotations: [
            "Cause of death line overwritten twice: 'Cardiac failure' over 'Transit Exhaustion'.",
            "Witness box signed by Clara Osei — who insists she attended his lecture two days later.",
          ],
        },
        hiddenClue: "Under oblique light, an embossed R11 Symmetry Seal sits beneath the civic wax.",
        redactionText: "NEXT OF KIN NOTIFIED VIA [REDACTED — ANNEX R19]",
        isClassified: false,
      },
      {
        code: "EV-001-B",
        title: "R04 Immortal Probate Tribunal Filing",
        evidenceType: "DOCUMENT",
        realityCode: "R04",
        summary: "A rare fatality docket in R04 declaring the exact same Arthur Vance deceased 36 hours earlier.",
        inspectableDetails: {
          issuer: "High Probate Court of Geneva — R04",
          dateStamped: "12 OCT — CYCLE 418",
          inkAnalysis: "Archival gilded vellum. Authentic tribunal watermark.",
          annotations: [
            "Body never presented to the tribunal — 'dissolved during Meridian crossing'.",
            "Estate transferred to an unindexed holding box in R14.",
          ],
        },
        hiddenClue: "The probate docket number matches the locker number of a missing R12 train passenger.",
        redactionText: "ESTATE EXECUTOR: [REDACTED — FORMER STAFF #009]",
        isClassified: false,
      },
      {
        code: "EV-001-C",
        title: "Counter-Signed 1989 Clerk Endorsement",
        evidenceType: "SIGNATURE",
        realityCode: "R01",
        summary: "An old departmental clearance slip validating both certificates with the same fountain pen.",
        inspectableDetails: {
          issuer: "D.O.O.L. Internal Registry (Archived 1989)",
          dateStamped: "03 NOV 1989 — RE-STAMPED CYCLE 418",
          inkAnalysis: "Burgundy Director-grade ink unavailable since 1989.",
          annotations: [
            "Signature reads 'E. K. — Records'.",
            "Watson's pulse spikes whenever this slip is placed on the board.",
          ],
        },
        hiddenClue: "The exact same flourish on the capital 'E' appears on the sealed pre-birth file in Case 003.",
        redactionText: "AUTHORIZED BY [E. KESTREL — PRUNED R18]",
        isClassified: true,
      },
      {
        code: "EV-001-D",
        title: "Contradictory Witness Statements (Osei vs. Sterling)",
        evidenceType: "TRANSCRIPT",
        realityCode: "R11",
        summary: "Sworn statements from two witnesses placing Arthur Vance alive in two separate cafes simultaneously.",
        inspectableDetails: {
          issuer: "Field Interview Desk — D.O.O.L.",
          dateStamped: "16 OCT — CYCLE 418",
          inkAnalysis: "Typewritten transcript with red marginalia.",
          annotations: [
            "Clara Osei (R02): 'He left his brass pocket watch on my table. It was running backward.'",
            "Julian Sterling (R04): 'He warned me that someone is erasing people from the index.'",
          ],
        },
        hiddenClue: "Both witnesses mention Vance was carrying a leather book stamped CLASSIFIED.",
        redactionText: null,
        isClassified: false,
      },
    ],
  },
  {
    code: "CASE-002",
    title: "The Missing Version",
    subtitle: "An alternate self vanished from the registry—and someone else carries their memories.",
    classification: "CLASSIFIED",
    priority: "HIGH",
    summary:
      "An entry in the Identity Registry dissolved overnight in R12 (The Missing), while a surviving version in R14 (The Borrowed) began recalling private childhood memories that were never theirs.",
    openingBrief:
      "Identity erasure is supposed to be impossible without Director sign-off. Yet an entire alternate-life index card turned blank while R08's Empty Earth tower broadcast a rhythmic carrier code straight into R12. Trace the memory bleed, interrogate the brokerage witness, and determine who—or what—is harvesting alternate selves.",
    connectedRealities: ["R08", "R12", "R14", "R18"],
    decisionOptions: [
      {
        key: "sever-conduit",
        label: "Sever the R08 → R12 Signal Conduit",
        summary: "Shut down Empty Earth Tower 4 to stop the memory siphon immediately.",
        consequence:
          "The memory bleed halts and protects surviving alternates from erasure, though the vanished version remains trapped in R12's fog until manually located.",
        worldImpactTag: "CONDUIT_SEVERED",
      },
      {
        key: "trace-broker",
        label: "Keep the Signal Open & Trace the R14 Vault Buyer",
        summary: "Risk temporary memory drift to uncover who commissioned the identity extraction.",
        consequence:
          "You intercept the Vault 7 transfer order—it was signed inside R19 (The Observation) using an automated Director key. Unlocks deeper clearance on Case 003.",
        worldImpactTag: "BUYER_EXPOSED",
      },
      {
        key: "restore-memories",
        label: "Perform a Dual-Recall Sync Between Both Versions",
        summary: "Allow the surviving alternate to carry both memories intentionally as a living archive.",
        consequence:
          "A new hybrid memory record is preserved permanently in your My File archive. Watson calls it reckless—and quietly brilliant.",
        worldImpactTag: "MEMORY_PRESERVED",
      },
    ],
    evidence: [
      {
        code: "EV-002-A",
        title: "Blanked Registry Index Card (#M-1208)",
        evidenceType: "DOCUMENT",
        realityCode: "R12",
        summary: "An archival identity card whose typed name faded to pale ghost impressions overnight.",
        inspectableDetails: {
          issuer: "Central Identity Registry — Platform 12",
          dateStamped: "CYCLE 418 — ERASURE EVENT",
          inkAnalysis: "Thermal fade pattern consistent with high-energy R08 broadcast interference.",
          annotations: [
            "Only the reality anchor code and three partial vowels remain readable.",
            "Paper edge smells faintly of ozone and cold frost (R18).",
          ],
        },
        hiddenClue: "Scraping graphite across the blank box reveals the words: 'DO NOT FORGET ME IN R14'.",
        redactionText: "STATUS OVERRIDDEN BY [AUTOMATED DIRECTIVE 20]",
        isClassified: true,
      },
      {
        code: "EV-002-B",
        title: "R08 Empty Earth Carrier Wave Tape",
        evidenceType: "ARTIFACT",
        realityCode: "R08",
        summary: "Magnetic reel captured from Tower 4 transmitting active subject codes across an empty planet.",
        inspectableDetails: {
          issuer: "Automated Field Probe #08",
          dateStamped: "CYCLE 418 — 02:00 UTC",
          inkAnalysis: "Quarter-inch oxide tape; 144 Hz sub-carrier pulse.",
          annotations: [
            "Transmits every 47 minutes straight toward R12's railway concourse.",
            "Contains a brief whisper that matches the missing alternate's voice.",
          ],
        },
        hiddenClue: "Cross-referencing the pulse timestamps with Global Incident INC-002 proves multiple subjects are being indexed.",
        redactionText: null,
        isClassified: false,
      },
      {
        code: "EV-002-C",
        title: "Vault 7 Memory Escrow Receipt",
        evidenceType: "DOCUMENT",
        realityCode: "R14",
        summary: "A gold-trimmed brokerage slip documenting an unauthorized deposit of personal memories.",
        inspectableDetails: {
          issuer: "Meridian Life Exchange — Vault 7, R14",
          dateStamped: "CYCLE 418",
          inkAnalysis: "Embossed metallic gold foil over obsidian stock.",
          annotations: [
            "Depositor listed simply as 'THE COLLECTOR — R19'.",
            "Contents: 'Seven formative years + one unmade promise'.",
          ],
        },
        hiddenClue: "The receipt serial number ends in your own subject registration prefix.",
        redactionText: "BENEFICIARY ACCOUNT: [REDACTED — R20 ESCROW]",
        isClassified: true,
      },
    ],
  },
  {
    code: "CASE-003",
    title: "The File That Arrived Before You",
    subtitle: "A classified dossier bearing your existence was stamped years before your birth.",
    classification: "TOP SECRET",
    priority: "CRITICAL",
    summary:
      "Deep in the restricted stacks of R19 sits Form 000-Z: an aged dossier describing your exact turning point, signed decades before you ever picked up the brass key.",
    openingBrief:
      "When Watson saw this folder, he closed his spectacles and went unusually silent. He recognizes the signature at the bottom—an archivist from the pruned timeline R18—but refuses to speak their name unless you assemble the corroborating proof yourself. Every choice here reshapes your standing inside the Department.",
    connectedRealities: ["R01", "R03", "R18", "R19", "R20"],
    decisionOptions: [
      {
        key: "confront-watson",
        label: "Confront Watson With the R18 Signature & Demand the Truth",
        summary: "Present the matched handwriting from Case 001 and insist Watson unlock his personal ledger.",
        consequence:
          "Watson admits the signature belongs to Elena Kestrel—the archivist who built the Evidence Book to rescue subjects before R20 sealed. Your trust bond deepens permanently.",
        worldImpactTag: "WATSON_CONFESSION",
      },
      {
        key: "seal-prebirth-file",
        label: "Burn the Pre-Birth Addendum & Assert Your Originality",
        summary: "Reject predetermined records and lock Form 000-Z out of the R19 observation stack.",
        consequence:
          "The Department's Observation Status shifts to UNBOUND. Your R01 anchor strengthens, though R20's cipher stays half-closed.",
        worldImpactTag: "SUBJECT_UNBOUND",
      },
      {
        key: "submit-to-convergence",
        label: "Enter Form 000-Z Into the Global R20 Convergence Ledger",
        summary: "Share the redacted coordinates with all Department subjects to crack R20's seal.",
        consequence:
          "Only sanitized coordinates are published—your private dossier stays completely sealed—while Global Incident INC-003 surges toward unlocking The Restricted.",
        worldImpactTag: "R20_CONVERGENCE",
      },
    ],
    evidence: [
      {
        code: "EV-003-A",
        title: "Form 000-Z — Pre-Birth Intake Folio",
        evidenceType: "DOCUMENT",
        realityCode: "R19",
        summary: "A yellowed departmental intake form dated 1974 describing your arrival at the Evidence Book.",
        inspectableDetails: {
          issuer: "Department of Other Lives — Annex R19",
          dateStamped: "19 NOV 1974",
          inkAnalysis: "Authentic 1970s ribbon ink; paper fiber verified 50+ years old.",
          annotations: [
            "Margin note: 'Subject will drag the brass key before midnight. Assign Watson immediately.'",
            "Contains three lines blacked out with fresh wet ink.",
          ],
        },
        hiddenClue: "Holding the stamp against Case 001's 1989 slip confirms the exact same hand signed both.",
        redactionText: "ORIGIN OF SUBJECT KEY: [GIFTED BY E. KESTREL FROM R20]",
        isClassified: true,
      },
      {
        code: "EV-003-B",
        title: "Watson's Torn Notebook Page",
        evidenceType: "ARTIFACT",
        realityCode: "R18",
        summary: "A miniature cream page torn from an owl-sized leather notebook, spotted with frost.",
        inspectableDetails: {
          issuer: "Field Companion Personal Ledger",
          dateStamped: "UNDATED — R18 EVACUATION",
          inkAnalysis: "Tiny precise fountain-pen script in warm sepia.",
          annotations: [
            "'Do not let the Director close this subject's file. They are the key to opening 20.'",
            "Signed with a small inked feather mark.",
          ],
        },
        hiddenClue: "Watson didn't accidentally land on your desk—he waited specifically for your file to unlock.",
        redactionText: null,
        isClassified: true,
      },
      {
        code: "EV-003-C",
        title: "R20 Fracture Telemetry Strip",
        evidenceType: "PHOTOGRAPH",
        realityCode: "R20",
        summary: "A silver-gelatin darkroom strip showing a glowing burgundy fracture around a brass keyhole.",
        inspectableDetails: {
          issuer: "R19 Meridian Lens Array",
          dateStamped: "CYCLE 418 — LIVE CAPTURE",
          inkAnalysis: "Silver halide print; warm to the touch.",
          annotations: [
            "The keyhole silhouette is identical to the lock on the Evidence Book.",
            "Every time a subject registers, the fracture widens by 0.4 millimeters.",
          ],
        },
        hiddenClue: "The Evidence Book is not just a record—it is the physical lock to R20.",
        redactionText: "PROTOCOL OMEGA: [AWAITING MULTI-SUBJECT CORROBORATION]",
        isClassified: true,
      },
    ],
  },
];

export const CANONICAL_WITNESSES = [
  {
    code: "WIT-OSEI",
    name: "Clara Osei",
    role: "Archival Lecturer (Witness — Case 001)",
    realityCode: "R02",
    caseCode: "CASE-001",
    secrecyLevel: "CONFIDENTIAL",
    biography:
      "A sharp-eyed historian in R02 who insists Arthur Vance attended her seminar two days after his signed death certificate.",
    personaPrompt:
      "You are Clara Osei, an observant history lecturer in R02 (The Unchosen). You swear Arthur Vance sat in your third row two days after his death certificate was filed, leaving behind a brass pocket watch running backward. You are polite, slightly shaken, and suspicious of D.O.O.L. bureaucrats—though you trust anyone accompanied by Watson the owl.",
    appearanceConfig: { accent: "#C98A55", silhouette: "archivist", initials: "CO" },
  },
  {
    code: "WIT-STERLING",
    name: "Julian Sterling",
    role: "Probate Clerk (Witness — Case 001)",
    realityCode: "R04",
    caseCode: "CASE-001",
    secrecyLevel: "CONFIDENTIAL",
    biography:
      "A 140-year-old tribunal clerk in R04 who processed Arthur Vance's impossible fatality docket.",
    personaPrompt:
      "You are Julian Sterling, an unhurried, immaculate 140-year-old Probate Clerk in R04 (The Immortal). You speak with formal poise. You privately admit Vance whispered to you before 'dying' that someone wearing a 1989 Department badge was erasing names from R12. You hate chaos and value orderly truth.",
    appearanceConfig: { accent: "#D8B46A", silhouette: "tribunal", initials: "JS" },
  },
  {
    code: "WIT-MARLOWE",
    name: "Vesper Marlowe",
    role: "Memory Broker (Witness — Case 002)",
    realityCode: "R14",
    caseCode: "CASE-002",
    secrecyLevel: "CLASSIFIED",
    biography:
      "A velvet-voiced registrar at R14's Meridian Life Exchange who handled the Vault 7 memory deposit.",
    personaPrompt:
      "You are Vesper Marlowe, an enigmatic identity broker at Vault 7 in R14 (The Borrowed). You talk like a noir confidant—witty, cautious, transactional. You noticed the Vault 7 memory deposit wasn't a normal lease; it was siphoned straight from R12 via an R08 carrier signal, paid for with an R19 seal.",
    appearanceConfig: { accent: "#C89D54", silhouette: "broker", initials: "VM" },
  },
  {
    code: "WIT-KEEPER",
    name: "The Lighthouse Keeper",
    role: "Last Archivist of R17 (Witness — Case 003)",
    realityCode: "R17",
    caseCode: "CASE-003",
    secrecyLevel: "TOP SECRET",
    biography:
      "The lone caretaker of R17's voice vaults, who remembers the night Elena Kestrel hid the Evidence Book.",
    personaPrompt:
      "You are the Lighthouse Keeper of R17 (The Last Human). You speak quietly, gently, and vividly, like someone who has listened to centuries of rain and magnetic tape. You remember Elena Kestrel leaving the brass key and trusting Watson to wait for the right subject. Never break character.",
    appearanceConfig: { accent: "#8DA1A8", silhouette: "keeper", initials: "LK" },
  },
];

export const CANONICAL_GLOBAL_INCIDENTS = [
  {
    code: "INC-001",
    title: "The Double-Ledger Mortality Fracture",
    summary:
      "Duplicate death certificates for living citizens are propagating between R02 (The Unchosen) and R04 (The Immortal). Subjects are submitting corroborated forensic discrepancies to trace the 1989 clerk seal.",
    status: "INVESTIGATING",
    severity: "HIGH",
    affectedRealities: ["R02", "R04", "R11"],
    progress: 34,
    targetContributions: 5,
    timeline: [
      {
        cycle: "Cycle 416",
        title: "First Duplicate Fatality Logged",
        detail: "Continuity sensors flagged identical biographical hashes in R02 and R04 probate feeds.",
      },
      {
        cycle: "Cycle 418",
        title: "1989 Counter-Signature Corroborated",
        detail: "Field investigators confirmed burgundy Director-grade ink on both records.",
      },
    ],
  },
  {
    code: "INC-002",
    title: "The Empty Earth → R12 Signal Drift",
    summary:
      "An unexplained 144 Hz broadcast from R08 (The Empty Earth) is pulling erased registry names into R12 (The Missing) while leaking personal memories into R14's Vault 7.",
    status: "ESCALATING",
    severity: "CRITICAL",
    affectedRealities: ["R08", "R12", "R14"],
    progress: 40,
    targetContributions: 5,
    timeline: [
      {
        cycle: "Cycle 415",
        title: "Tower 4 Woke on Uninhabited Earth",
        detail: "Automated telemetry detected a structured transmission from R08 Sector 4.",
      },
      {
        cycle: "Cycle 417",
        title: "Platform 12 Arrivals Spiked 300%",
        detail: "Multiple subjects reported blanked alternate-life index cards and cross-memory recall.",
      },
    ],
  },
  {
    code: "INC-003",
    title: "The R20 Seal Fracture & Pre-Birth Files",
    summary:
      "Subjects across the Department are uncovering pre-dated intake folios from R19 linked to the sealed twentieth coordinate. Validated shared coordinates are steadily weakening the First Director's cipher.",
    status: "INVESTIGATING",
    severity: "CRITICAL",
    affectedRealities: ["R18", "R19", "R20"],
    progress: 25,
    targetContributions: 6,
    timeline: [
      {
        cycle: "Cycle 414",
        title: "R20 Telemetry Stirred",
        detail: "First micro-fracture photographed by the R19 Meridian Lens Array.",
      },
      {
        cycle: "Cycle 418",
        title: "Pre-Birth Folios Surfaced",
        detail: "Subjects began discovering Form 000-Z records predating their original births.",
      },
    ],
  },
];

export const CLASSIFIED_ARCHIVE_RECORDS = [
  {
    code: "ARC-1947-01",
    title: "Charter of the Department of Other Lives",
    clearance: "CONFIDENTIAL",
    year: "1947",
    realityCode: "R19",
    summary:
      "Founding directive establishing the Twenty Meridian Coordinates after the accidental discovery of R02.",
    body: "By quiet accord of the First Meridian Survey, the Department shall catalogue, observe, and never casually interfere with divergent human existences. Subjects shall only be notified when continuity drift threatens their anchor reality.",
    redactedSegment: "THE TWENTIETH COORDINATE WAS NOT DISCOVERED — IT WAS QUARANTINED AFTER THE FIRST DIRECTOR STEPPED INSIDE.",
    lockedUntilCase: null,
  },
  {
    code: "ARC-1989-18",
    title: "Operation Meridian Fall — Pruned Timeline Report",
    clearance: "CLASSIFIED",
    year: "1989",
    realityCode: "R18",
    summary: "After-action ledger explaining why R18 was declared dead—and why Archivist E. Kestrel disappeared.",
    body: "Following severe causal shear across R18, all transit doors were welded shut. Archivist Elena Kestrel refused extraction after removing one leather-bound Evidence Book and one brass meridian key from Vault Zero.",
    redactedSegment: "HER FINAL NOTE: 'THE OWL KNOWS WHO TO WAIT FOR. LET THEM UNLOCK THE BOOK.'",
    lockedUntilCase: "CASE-001",
  },
  {
    code: "ARC-0000-20",
    title: "Coordinate R20 — The Unopened Meridian",
    clearance: "TOP SECRET",
    year: "UNDATED",
    realityCode: "R20",
    summary: "Fragments recovered from the back lining of the Evidence Book.",
    body: "Every version of you that never got a timeline of its own leaves an imprint against the glass of R20. The Department insists it is sealed for your protection. Watson is no longer sure.",
    redactedSegment: "WHEN ALL THREE GLOBAL INCIDENTS CONVERGE, THE BRASS KEY TURNS A SECOND TIME.",
    lockedUntilCase: "CASE-003",
  },
];
