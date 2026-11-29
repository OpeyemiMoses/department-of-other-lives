import { PortraitVariant } from "@/components/art/IllustratedPortrait";

export interface RealityPullArchetype {
  realityCode: string;
  shortLabel: string;
  blurb: string;
  archetypeHint: string;
  species: "human" | "horse" | "cat" | "crow" | "octopus";
  portraitVariant: PortraitVariant;
  category: "Animal" | "Opposite Gender" | "Status & Wealth" | "Strange Branch";
}

/**
 * Every canonical reality (R02–R20) maps to a distinct alternate version of the player
 * that can be pulled straight out of that world and seated at the Thanksgiving table.
 */
export const REALITY_PULL_CATALOG: RealityPullArchetype[] = [
  {
    realityCode: "R04",
    shortLabel: "Opposite-Gender You",
    blurb: "Opposite gender presentation, sharper wardrobe, convinced the family likes them better.",
    archetypeHint:
      "Opposite-gender version of the subject (if the subject sounds male, make her unmistakably female with a feminine variant of their name; if female, make him unmistakably male). Confident, sharp-tongued, loves comparing dating stories and reminding R01 that the family favors them.",
    species: "human",
    portraitVariant: "alt-female",
    category: "Opposite Gender",
  },
  {
    realityCode: "R05",
    shortLabel: "Thoroughbred Horse You",
    blurb: "Born a dignified racehorse. Eats carrots off porcelain and brags about paying zero rent.",
    archetypeHint:
      "A prized bay thoroughbred racehorse version of the subject who eats roasted carrots off fine china, refuses turkey, and calmly reminds everyone that horses do not pay rent, answer emails, or attend meetings.",
    species: "horse",
    portraitVariant: "horse",
    category: "Animal",
  },
  {
    realityCode: "R06",
    shortLabel: "House Cat You",
    blurb: "A spoiled tuxedo cat sitting directly on the tablecloth, knocking forks off the edge.",
    archetypeHint:
      "A pampered tuxedo house cat version of the subject who sleeps 17 hours a day, sits directly on top of the Thanksgiving centerpiece, and casually pushes bread rolls and wine glasses onto the floor while judging everyone's posture.",
    species: "cat",
    portraitVariant: "cat",
    category: "Animal",
  },
  {
    realityCode: "R07",
    shortLabel: "Billionaire You",
    blurb: "Arrived late from a private airstrip. Painfully 'humble' while offering to pay everyone's rent.",
    archetypeHint:
      "An insufferably wealthy old-money billionaire version of the subject who pretends to be down-to-earth while constantly dropping mentions of their vineyard, driver, and offering to pay off R01's bills just to flex.",
    species: "human",
    portraitVariant: "alt-1",
    category: "Status & Wealth",
  },
  {
    realityCode: "R13",
    shortLabel: "Chandelier Crow You",
    blurb: "A remarkably petty black crow perched above the table stealing spoons and spilling secrets.",
    archetypeHint:
      "An unusually sharp-tongued black crow version of the subject wearing tiny spectacles, perched on the dining room chandelier hoarding silver forks and casually airing everyone's private gossip.",
    species: "crow",
    portraitVariant: "crow",
    category: "Animal",
  },
  {
    realityCode: "R15",
    shortLabel: "Formal Octopus You",
    blurb: "An articulate deep-water octopus in a waistcoat juggling four wine glasses at once.",
    archetypeHint:
      "A dignified Victorian deep-water octopus version of the subject wearing a damp burgundy waistcoat and brass monocle, effortlessly juggling four dishes at once while mildly pitying two-armed humans.",
    species: "octopus",
    portraitVariant: "octopus",
    category: "Animal",
  },
  {
    realityCode: "R11",
    shortLabel: "Famous Celebrity You",
    blurb: "Opposite-gender A-list star wearing dark sunglasses indoors and 'hating the attention'.",
    archetypeHint:
      "An insufferably famous opposite-gender celebrity version of the subject who wears sunglasses at the dinner table, claims they just want a quiet normal life, and name-drops awards in every sentence.",
    species: "human",
    portraitVariant: "alt-female",
    category: "Opposite Gender",
  },
  {
    realityCode: "R03",
    shortLabel: "The Forgotten You",
    blurb: "Nobody remembers inviting them — yet they have been sitting quietly at the table all night.",
    archetypeHint:
      "A dry, understated version of the subject from the Forgotten reality whom nobody remembers inviting to Thanksgiving, yet they brought a homemade pie and politely notice every lie told at the table.",
    species: "human",
    portraitVariant: "alt-2",
    category: "Strange Branch",
  },
  {
    realityCode: "R08",
    shortLabel: "Last-Person-on-Earth You",
    blurb: "Hasn't spoken to another living soul in four years. Overwhelmingly emotional about mashed potatoes.",
    archetypeHint:
      "The lone survivor version of the subject from Empty Earth who hasn't heard another human voice in four years and is deeply, awkwardly thrilled just to pass the gravy and hear people argue.",
    species: "human",
    portraitVariant: "alt-4",
    category: "Strange Branch",
  },
  {
    realityCode: "R10",
    shortLabel: "1894 Aristocrat You",
    blurb: "Victorian estate owner horrified by modern slang and bragging about owning three carriages.",
    archetypeHint:
      "A formal 1894 Victorian aristocrat version of the subject who speaks in crisp period manners, is baffled by phones and modern jobs, and quietly boasts about owning an estate and three carriages.",
    species: "human",
    portraitVariant: "witness-1",
    category: "Status & Wealth",
  },
  {
    realityCode: "R16",
    shortLabel: "Smugly Enlightened Monk You",
    blurb: "Gave up all earthly possessions and somehow still brags harder than the billionaire.",
    archetypeHint:
      "A serene ascetic monk version of the subject who renounced money and ambition yet subtly brags about how much more peaceful and evolved they are than everyone else at dinner.",
    species: "human",
    portraitVariant: "alt-0",
    category: "Status & Wealth",
  },
  {
    realityCode: "R17",
    shortLabel: "Reckless Lucky You",
    blurb: "Made every terrible decision you were smart enough to avoid — and somehow won every bet.",
    archetypeHint:
      "A wildly lucky reckless version of the subject who ignored every sensible warning, took every crazy risk R01 avoided, and somehow stumbled into a ridiculously fun, charmed life.",
    species: "human",
    portraitVariant: "alt-3",
    category: "Strange Branch",
  },
  {
    realityCode: "R19",
    shortLabel: "Department Auditor You",
    blurb: "Brought a clipboard to Thanksgiving and keeps asking who approved the turkey budget.",
    archetypeHint:
      "A deadpan middle-management bureaucrat version of the subject who works inside Annex R19, brought a ledger to Thanksgiving dinner, and treats family gossip like a compliance audit.",
    species: "human",
    portraitVariant: "witness-0",
    category: "Strange Branch",
  },
  {
    realityCode: "R20",
    shortLabel: "The Unwritten Draft You",
    blurb: "Hasn't finished deciding what species, gender, or era they belong to yet.",
    archetypeHint:
      "An eerie, witty half-finished draft of the subject from R20 who occasionally shifts mid-sentence between memories of being human, a bird, and an aristocratic woman, treating reality like rough pencil sketches.",
    species: "human",
    portraitVariant: "chimera",
    category: "Strange Branch",
  },
];

export function getPullArchetype(realityCode: string): RealityPullArchetype {
  return (
    REALITY_PULL_CATALOG.find((item) => item.realityCode === realityCode) || {
      realityCode,
      shortLabel: `Alternate You (${realityCode})`,
      blurb: `Pulled directly from Reality ${realityCode}.`,
      archetypeHint: `A sharply contrasting version of the subject shaped by Reality ${realityCode}.`,
      species: "human",
      portraitVariant: "alt-0",
      category: "Strange Branch",
    }
  );
}
