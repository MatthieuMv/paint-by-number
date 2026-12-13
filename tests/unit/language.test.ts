import { expect, test } from "bun:test";
import { preferredLanguage } from "../../src/i18n/language";
import { ENGLISH, FRENCH } from "../../src/i18n/texts";
import { starryNight } from "../../src/levels/starry-night/level";

test("picks the first device language that the game speaks", () => {
  expect(preferredLanguage(["fr-CA", "en"])).toBe("fr");
  expect(preferredLanguage(["de-DE", "fr"])).toBe("fr");
  expect(preferredLanguage(["ja"])).toBe("en");
  expect(preferredLanguage([])).toBe("en");
});

test("never shows the word difficulty to players", () => {
  const shown = JSON.stringify([ENGLISH, FRENCH, starryNight.texts]).toLowerCase();
  expect(shown).not.toMatch(/difficult|facile|easy|hard/);
});
