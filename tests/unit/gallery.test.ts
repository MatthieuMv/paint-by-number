import { expect, test } from "bun:test";
import { SaveSystem, saveNameOf } from "../../src/core/saveSystem";
import { LANGUAGES } from "../../src/i18n/language";
import { CATALOG, findPainting } from "../../src/levels/catalog";

function createSaves(): SaveSystem {
  const values = new Map<string, string>();
  return new SaveSystem({ getItem: (key) => values.get(key) ?? null, setItem: (key, value) => void values.set(key, value), removeItem: (key) => void values.delete(key) });
}

test("the first known painting wins, and an unknown one opens the first of the gallery", () => {
  expect(findPainting("great-wave", "starry-night").card.identifier).toBe("great-wave");
  expect(findPainting(null, "great-wave").card.identifier).toBe("great-wave");
  expect(findPainting("unknown", null).card.identifier).toBe("starry-night");
});

test("every painting has its own name and its texts in every language", () => {
  expect(new Set(CATALOG.map(({ card }) => card.identifier)).size).toBe(CATALOG.length);
  for (const { card } of CATALOG) for (const language of LANGUAGES) for (const text of Object.values(card.texts[language])) expect(text.length).toBeGreaterThan(0);
});

test("progress is kept per painting, and the gallery shows the furthest cut", () => {
  const saves = createSaves();
  saves.savePainting(saveNameOf("great-wave", "cosy"), { version: "a", filledRegions: [1], selectedColor: 0, progress: 0.2 });
  saves.savePainting(saveNameOf("great-wave", "detailed"), { version: "b", filledRegions: [1, 2], selectedColor: 0, progress: 0.6 });
  expect(saves.bestProgress("great-wave")).toBe(0.6);
  expect(saves.bestProgress("starry-night")).toBe(0);
});
