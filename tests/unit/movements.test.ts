import { expect, test } from "bun:test";
import { SaveSystem, saveNameOf } from "../../src/core/saveSystem";
import { LANGUAGES } from "../../src/i18n/language";
import { findPainting, movementOf, MOVEMENTS, paintingToOpen, progressOfMovement, type CatalogEntry, type Movement } from "../../src/levels/catalog";

function createSaves(): SaveSystem {
  const values = new Map<string, string>();
  return new SaveSystem({ getItem: (key) => values.get(key) ?? null, setItem: (key, value) => void values.set(key, value), removeItem: (key) => void values.delete(key) });
}

const PAINTINGS = MOVEMENTS.flatMap(({ paintings }) => paintings);

/** A movement with as many paintings as needed: the real ones may have a single one. */
function createMovement(...identifiers: [string, ...string[]]): Movement {
  const entries = identifiers.map((identifier): CatalogEntry => ({ ...PAINTINGS[0]!, card: { ...PAINTINGS[0]!.card, identifier } }));
  return { ...MOVEMENTS[0], paintings: entries as unknown as Movement["paintings"] };
}

test("a painting is found by its name, with its movement", () => {
  expect(findPainting("great-wave")?.card.identifier).toBe("great-wave");
  expect(movementOf("great-wave")?.identifier).toBe("ukiyo-e");
  expect(findPainting("unknown")).toBeUndefined();
  expect(movementOf(null)).toBeUndefined();
});

test("every painting belongs to one movement, and everything has its texts in every language", () => {
  expect(new Set(MOVEMENTS.map(({ identifier }) => identifier)).size).toBe(MOVEMENTS.length);
  expect(new Set(PAINTINGS.map(({ card }) => card.identifier)).size).toBe(PAINTINGS.length);
  const texts = [...MOVEMENTS.map((movement) => movement.texts), ...PAINTINGS.map(({ card }) => card.texts)];
  for (const own of texts) for (const language of LANGUAGES) for (const text of Object.values(own[language])) expect(text.length).toBeGreaterThan(0);
});

test("the shape written on a card is the shape of its painting", async () => {
  for (const { card } of PAINTINGS) {
    const { width, height } = await Bun.file(`public${card.folder}/cosy/regions.json`).json();
    expect(card.aspect).toBeCloseTo(width / height, 1);
  }
});

test("a movement opens on the painting opened last, then on the first one left to finish", () => {
  const movement = createMovement("first", "second", "third");
  const opened = (last: string | null, progress: Record<string, number>): string => paintingToOpen(movement, last, (painting) => progress[painting] ?? 0).card.identifier;
  expect(opened("second", {})).toBe("second");
  expect(opened("from another movement", { first: 1, second: 0.4 })).toBe("second");
  expect(opened(null, {})).toBe("first");
  expect(opened(null, { first: 1, second: 1, third: 1 })).toBe("first");
});

test("the progress of a movement counts finished paintings, and the share of those in progress", () => {
  const progress: Record<string, number> = { first: 1, second: 0.5 };
  expect(progressOfMovement(createMovement("first", "second"), (painting) => progress[painting] ?? 0)).toEqual({ finished: 1, total: 2, share: 0.75 });
});

test("progress is kept per painting and per cut, and the furthest cut counts", () => {
  const saves = createSaves();
  saves.savePainting(saveNameOf("great-wave", "cosy"), { version: "a", filledRegions: [1], selectedColor: 0, progress: 0.2 });
  saves.savePainting(saveNameOf("great-wave", "detailed"), { version: "b", filledRegions: [1, 2], selectedColor: 0, progress: 0.6 });
  expect(saves.progressOf("great-wave", "cosy")).toBe(0.2);
  expect(saves.bestProgress("great-wave")).toBe(0.6);
  expect(saves.bestProgress("starry-night")).toBe(0);
});
