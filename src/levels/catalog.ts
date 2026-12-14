import type { Language } from "../i18n/language";
import type { Level, MovementTexts, PaintingCard } from "./level";
import { autumnCard } from "./autumn/card";
import { fightingTemeraireCard } from "./fighting-temeraire/card";
import { girlWithAPearlEarringCard } from "./girl-with-a-pearl-earring/card";
import { greatWaveCard } from "./great-wave/card";
import { largeBlueHorsesCard } from "./large-blue-horses/card";
import { monaLisaCard } from "./mona-lisa/card";
import { redBalloonCard } from "./red-balloon/card";
import { starryNightCard } from "./starry-night/card";
import { theKissCard } from "./the-kiss/card";
import { theSwingCard } from "./the-swing/card";

export interface CatalogEntry {
  card: PaintingCard;
  /** The code of a level is downloaded only when its painting is chosen. */
  loadLevel(): Promise<Level>;
}

export interface Movement {
  identifier: string;
  texts: Record<Language, MovementTexts>;
  /** In the order of the swipe. The first one hangs on the wall for the whole movement. */
  paintings: readonly [CatalogEntry, ...CatalogEntry[]];
}

/** Every art movement of the game, in the order of the wall: the West from the oldest to the latest, then Ukiyo-e, which has a history of its own. */
export const MOVEMENTS: readonly [Movement, ...Movement[]] = [
  {
    identifier: "renaissance",
    texts: {
      en: { name: "Renaissance", dates: "1400 – 1520" },
      fr: { name: "Renaissance", dates: "1400 – 1520" },
    },
    paintings: [{ card: monaLisaCard, loadLevel: async () => (await import("./mona-lisa/level")).monaLisa }],
  },
  {
    identifier: "mannerism",
    texts: {
      en: { name: "Mannerism", dates: "1520 – 1600" },
      fr: { name: "Maniérisme", dates: "1520 – 1600" },
    },
    paintings: [{ card: autumnCard, loadLevel: async () => (await import("./autumn/level")).autumn }],
  },
  {
    identifier: "baroque",
    texts: {
      en: { name: "Baroque", dates: "1600 – 1750" },
      fr: { name: "Baroque", dates: "1600 – 1750" },
    },
    paintings: [
      {
        card: girlWithAPearlEarringCard,
        loadLevel: async () => (await import("./girl-with-a-pearl-earring/level")).girlWithAPearlEarring,
      },
    ],
  },
  {
    identifier: "rococo",
    texts: {
      en: { name: "Rococo", dates: "1720 – 1790" },
      fr: { name: "Rococo", dates: "1720 – 1790" },
    },
    paintings: [{ card: theSwingCard, loadLevel: async () => (await import("./the-swing/level")).theSwing }],
  },
  {
    identifier: "romanticism",
    texts: {
      en: { name: "Romanticism", dates: "1820 – 1855" },
      fr: { name: "Romantisme", dates: "1820 – 1855" },
    },
    paintings: [{ card: fightingTemeraireCard, loadLevel: async () => (await import("./fighting-temeraire/level")).fightingTemeraire }],
  },
  {
    identifier: "post-impressionism",
    texts: {
      en: { name: "Post-Impressionism and Symbolism", dates: "1875 – 1910" },
      fr: { name: "Postimpressionnisme et symbolisme", dates: "1875 – 1910" },
    },
    paintings: [
      { card: starryNightCard, loadLevel: async () => (await import("./starry-night/level")).starryNight },
      { card: theKissCard, loadLevel: async () => (await import("./the-kiss/level")).theKiss },
    ],
  },
  {
    identifier: "expressionism",
    texts: {
      en: { name: "Expressionism", dates: "1905 – 1920" },
      fr: { name: "Expressionnisme", dates: "1905 – 1920" },
    },
    paintings: [{ card: largeBlueHorsesCard, loadLevel: async () => (await import("./large-blue-horses/level")).largeBlueHorses }],
  },
  {
    identifier: "abstract-art",
    texts: {
      en: { name: "Abstract Art", dates: "1906 – today" },
      fr: { name: "Art abstrait", dates: "De 1906 à nos jours" },
    },
    paintings: [{ card: redBalloonCard, loadLevel: async () => (await import("./red-balloon/level")).redBalloon }],
  },
  {
    identifier: "ukiyo-e",
    texts: {
      en: { name: "Ukiyo-e", dates: "17th – 19th century" },
      fr: { name: "Ukiyo-e", dates: "XVIIᵉ – XIXᵉ siècle" },
    },
    paintings: [{ card: greatWaveCard, loadLevel: async () => (await import("./great-wave/level")).greatWave }],
  },
];

export function findPainting(identifier: string | null): CatalogEntry | undefined {
  return MOVEMENTS.flatMap(({ paintings }) => paintings).find(({ card }) => card.identifier === identifier);
}

/** The movement that holds a painting, if the game knows it. */
export function movementOf(painting: string | null): Movement | undefined {
  return MOVEMENTS.find(({ paintings }) => paintings.some(({ card }) => card.identifier === painting));
}

/** Where a movement opens: on the painting opened last, or on the first one left to finish. */
export function paintingToOpen({ paintings }: Movement, lastPainting: string | null, progressOf: (painting: string) => number): CatalogEntry {
  return paintings.find(({ card }) => card.identifier === lastPainting) ?? paintings.find(({ card }) => progressOf(card.identifier) < 1) ?? paintings[0];
}

export interface MovementProgress {
  finished: number;
  total: number;
  /** From 0 to 1, with the paintings still in progress. */
  share: number;
}

export function progressOfMovement({ paintings }: Movement, progressOf: (painting: string) => number): MovementProgress {
  const progress = paintings.map(({ card }) => progressOf(card.identifier));
  return {
    finished: progress.filter((share) => share >= 1).length,
    total: progress.length,
    share: progress.reduce((sum, share) => sum + share, 0) / progress.length,
  };
}
