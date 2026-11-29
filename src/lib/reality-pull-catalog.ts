import { PortraitVariant } from "@/components/art/IllustratedPortrait";

export interface RealityPullArchetype {
  realityCode: string;
  shortLabel: string;
  blurb: string;
  archetypeHint: string;
  species: string;
  portraitVariant: PortraitVariant;
  category: "Animal" | "Opposite Gender" | "Surreal & Objects" | "Status & Age";
}

/**
 * Every canonical reality (R02 - R20) maps to a deeply weird, distinct alternate version
 * of the player that can be pulled out and seated at the Thanksgiving table.
 */
export const REALITY_PULL_CATALOG: RealityPullArchetype[] = [
  {
    realityCode: "R04",
    shortLabel: "Opposite-Gender You",
    blurb: "Opposite gender with your exact brain. Roasts habits you thought nobody noticed and married your crush.",
    archetypeHint:
      "Opposite-gender version of the subject (if subject sounds male, make her unmistakably female with a feminine variant of their name; if female, make him unmistakably male). Eerily specific about living in a different body with the subject's exact mind, teasing secret habits and claiming the family prefers them.",
    species: "human",
    portraitVariant: "alt-female",
    category: "Opposite Gender",
  },
  {
    realityCode: "R05",
    shortLabel: "Thoroughbred Horse You",
    blurb: "Born a bay stallion. Offended by leather shoes, once bit a duke on the shoulder and got apples for it.",
    archetypeHint:
      "A four-year-old bay thoroughbred horse version of the subject with unsettling aristocratic horse-logic: offended by leather shoes, casually reminiscing about biting an ambassador and being praised, quietly looking down on fragile two-legged humans.",
    species: "horse",
    portraitVariant: "horse",
    category: "Animal",
  },
  {
    realityCode: "R06",
    shortLabel: "Tuxedo House Cat You",
    blurb: "Stares at blank corners claiming the wallpaper whispers in your mother's voice. Pushes heirlooms off ledges.",
    archetypeHint:
      "An unsettlingly perceptive tuxedo house cat version of the subject who stares at empty walls claiming invisible visitors are standing behind you, calmly knocks valuable items off the table mid-sentence, and knows secrets whispered in dark rooms.",
    species: "cat",
    portraitVariant: "cat",
    category: "Animal",
  },
  {
    realityCode: "R17",
    shortLabel: "Three Raccoons in Your Coat",
    blurb: "Three raccoons stacked inside your exact trench coat insisting deadpan they are one employed adult.",
    archetypeHint:
      "Three unusually coordinated raccoons stacked inside the subject's exact winter coat, aggressively insisting they are a single normal employed human adult while their midsection shifts and pockets dinner rolls.",
    species: "raccoons",
    portraitVariant: "raccoons",
    category: "Surreal & Objects",
  },
  {
    realityCode: "R19",
    shortLabel: "Grandfather Clock You",
    blurb: "A 1912 mahogany clock with your voice and eyes. Chimes loudly whenever someone at dinner lies.",
    archetypeHint:
      "An antique 1912 mahogany grandfather clock containing the subject's exact voice, eyes, and insecurities. Interrupts liars with a loud 'BONG', hates sitting near radiators, and quietly counts backward.",
    species: "clock",
    portraitVariant: "clock",
    category: "Surreal & Objects",
  },
  {
    realityCode: "R20",
    shortLabel: "94-Year-Old You",
    blurb: "Arrived from seventy years ahead in a velvet robe to roast mistakes you haven't even made yet.",
    archetypeHint:
      "The 94-year-old future version of the subject in a burgundy velvet robe who sighs at R01's haircut, refuses to explain how they got rich, and drops weirdly specific warnings about mistakes R01 hasn't made yet in 2034.",
    species: "human",
    portraitVariant: "elder",
    category: "Status & Age",
  },
  {
    realityCode: "R13",
    shortLabel: "Chandelier Crow You",
    blurb: "Perched overhead stealing silverware and casually reciting things you muttered alone at 2 AM.",
    archetypeHint:
      "A sharp-tongued black crow wearing brass spectacles, perched on the chandelier hoarding silver spoons and casually airing embarrassing private thoughts the subject muttered alone at 2 AM.",
    species: "crow",
    portraitVariant: "crow",
    category: "Animal",
  },
  {
    realityCode: "R15",
    shortLabel: "Formal Octopus You",
    blurb: "Dignified deep-water octopus with three hearts asking why humans waste their only one.",
    archetypeHint:
      "A cultured deep-water octopus in a damp waistcoat juggling four glasses, genuinely bewildered that humans have only two arms and one heart yet still pick the wrong people.",
    species: "octopus",
    portraitVariant: "octopus",
    category: "Animal",
  },
  {
    realityCode: "R07",
    shortLabel: "Old-Money Billionaire You",
    blurb: "Painfully 'humble' while casually offering to buy the entire building just to make a point.",
    archetypeHint:
      "An insufferably wealthy billionaire version of the subject who pretends to be grounded while subtly humiliating everyone else over dinner and offering to buy their childhood home.",
    species: "human",
    portraitVariant: "alt-1",
    category: "Status & Age",
  },
  {
    realityCode: "R11",
    shortLabel: "Famous Opposite-Gender You",
    blurb: "A-list opposite-gender star wearing dark sunglasses indoors, acting haunted by their own fame.",
    archetypeHint:
      "An insufferably famous opposite-gender celebrity version of the subject wearing dark glasses at dinner, claiming they envy normal life while constantly steering conversation back to their awards.",
    species: "human",
    portraitVariant: "alt-female",
    category: "Opposite Gender",
  },
  {
    realityCode: "R03",
    shortLabel: "The Uninvited You",
    blurb: "Nobody remembers inviting them, yet they have been sitting quietly at your table since Tuesday.",
    archetypeHint:
      "An eerie, soft-spoken version of the subject from the Forgotten reality whom nobody remembers inviting, yet they know every lie told in the room and politely remind everyone which memories they erased.",
    species: "human",
    portraitVariant: "alt-2",
    category: "Surreal & Objects",
  },
  {
    realityCode: "R08",
    shortLabel: "Last-Human-on-Earth You",
    blurb: "Hasn't heard another living voice in four years. Deeply emotional about simply hearing people argue.",
    archetypeHint:
      "The lone survivor version of the subject from Empty Earth who hasn't spoken to another living soul in four years and keeps getting weirdly misty-eyed just watching people bicker over dinner.",
    species: "human",
    portraitVariant: "alt-4",
    category: "Surreal & Objects",
  },
  {
    realityCode: "R10",
    shortLabel: "1894 Estate Aristocrat You",
    blurb: "Horrified by modern shoes, insists on dueling anyone who interrupts them before dessert.",
    archetypeHint:
      "A crisp 1894 aristocratic version of the subject baffled by modern life, deeply offended by casual posture, and eager to settle petty dinner disagreements by duel on the lawn.",
    species: "human",
    portraitVariant: "witness-1",
    category: "Status & Age",
  },
  {
    realityCode: "R16",
    shortLabel: "Smugly Enlightened Monk You",
    blurb: "Renounced all possessions yet somehow brags harder than the billionaire about having zero ego.",
    archetypeHint:
      "A serene ascetic monk version of the subject who gave away everything they owned and still finds passive-aggressive ways to brag about being vastly more enlightened than everyone else at dinner.",
    species: "human",
    portraitVariant: "alt-0",
    category: "Status & Age",
  },
];

export function getPullArchetype(realityCode: string): RealityPullArchetype {
  return (
    REALITY_PULL_CATALOG.find((item) => item.realityCode === realityCode) || {
      realityCode,
      shortLabel: `Alternate You (${realityCode})`,
      blurb: `Pulled directly from Reality ${realityCode}.`,
      archetypeHint: `A surreal, sharply contrasting version of the subject from Reality ${realityCode}.`,
      species: "human",
      portraitVariant: "alt-0",
      category: "Surreal & Objects",
    }
  );
}

export function inferPortraitForCustomPrompt(prompt: string): {
  portraitVariant: PortraitVariant;
  species: string;
} {
  const p = prompt.toLowerCase();
  if (/horse|stallion|pony|donkey|unicorn|zebra/.test(p)) {
    return { portraitVariant: "horse", species: "horse" };
  }
  if (/cat|kitten|feline|lion|tiger|panther|dog|wolf/.test(p)) {
    return { portraitVariant: "cat", species: "cat" };
  }
  if (/crow|raven|pigeon|bird|owl|duck|goose|seagull|parrot/.test(p)) {
    return { portraitVariant: "crow", species: "crow" };
  }
  if (/octopus|squid|crab|fish|shark|whale|alien|tentacle/.test(p)) {
    return { portraitVariant: "octopus", species: "octopus" };
  }
  if (/raccoon|ferret|possum|coat|twins|three/.test(p)) {
    return { portraitVariant: "raccoons", species: "raccoons" };
  }
  if (/clock|vending|fridge|lamp|chair|house|furniture|toaster|robot|machine|elevator|car/.test(p)) {
    return { portraitVariant: "clock", species: "object" };
  }
  if (/old|elder|grandma|grandpa|90|94|80|ancient|future|retired/.test(p)) {
    return { portraitVariant: "elder", species: "human" };
  }
  if (/woman|female|girl|queen|princess|mother|sister|actress|diva|wife/.test(p)) {
    return { portraitVariant: "alt-female", species: "human" };
  }
  return { portraitVariant: "chimera", species: "custom" };
}
