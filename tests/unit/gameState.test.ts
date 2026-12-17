import { describe, expect, test } from "bun:test";
import { GameState } from "../../src/core/gameState";
import { SaveSystem } from "../../src/core/saveSystem";

const regions = [
  { color: 0, area: 10 },
  { color: 0, area: 10 },
  { color: 1, area: 50 },
  { color: 2, area: 5 },
];

describe("game state", () => {
  test("starts without a color in hand, so nothing can be painted yet", () => {
    const state = new GameState(regions, 3);
    expect(state.selectedColor).toBeNull();
    expect(state.fill(0)).toBeNull();
  });

  test("ignores a region of another color", () => {
    const state = new GameState(regions, 3);
    state.selectColor(1);
    expect(state.fill(0)).toBeNull();
    expect(state.progress).toBe(0);
  });

  test("moves on to the next color when one is finished", () => {
    const state = new GameState(regions, 3);
    state.selectColor(1);
    expect(state.fill(2)).toEqual({ color: 1, colorFinished: true, paintingFinished: false });
    expect(state.selectedColor).toBe(2);
    expect(state.selectColor(1)).toBe(false);
    expect(state.fill(2)).toBeNull();
  });

  test("goes back to the closest color before when the last one is finished", () => {
    const state = new GameState(regions, 3);
    state.selectColor(2);
    state.fill(3);
    expect(state.selectedColor).toBe(1);
  });

  test("skips the colors that are already finished", () => {
    const state = new GameState(regions, 3);
    state.selectColor(1);
    state.fill(2);
    state.selectColor(0);
    state.fill(0);
    state.fill(1);
    expect(state.selectedColor).toBe(2);
  });

  test("finishes when every region is filled", () => {
    const state = new GameState(regions, 3);
    state.selectColor(1);
    state.fill(2);
    state.selectColor(0);
    state.fill(0);
    expect(state.colorProgress(0)).toBe(0.5);
    state.fill(1);
    expect(state.fill(3)).toEqual({ color: 2, colorFinished: true, paintingFinished: true });
    expect(state.isFinished).toBe(true);
    expect(state.selectedColor).toBeNull();
  });

  test("restores a saved game and skips bad entries", () => {
    const state = new GameState(regions, 3);
    state.restore([2, 2, 99, -1], 2);
    expect(state.filledRegions()).toEqual([2]);
    expect(state.selectedColor).toBe(2);
    state.reset();
    expect(state.progress).toBe(0);
    expect(state.selectedColor).toBeNull();
  });
});

const DEFAULTS = { muted: false, cut: "cosy", painting: null, language: null, numberSize: "normal", reducedMotion: null, developerMode: false } as const;

describe("save system", () => {
  const createStorage = () => {
    const values = new Map<string, string>();
    return {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => void values.set(key, value),
      removeItem: (key: string) => void values.delete(key),
    };
  };

  test("gives back what was saved", () => {
    const saves = new SaveSystem(createStorage());
    const painting = { version: "a", filledRegions: [1, 2], selectedColor: 0 };
    saves.savePainting("starry-night", painting);
    expect(saves.loadPainting("starry-night", "a")).toEqual(painting);
  });

  test("drops a save made on another region map", () => {
    const saves = new SaveSystem(createStorage());
    saves.savePainting("starry-night", { version: "a", filledRegions: [1], selectedColor: 0 });
    expect(saves.loadPainting("starry-night", "b")).toBeNull();
  });

  test("works without storage", () => {
    const saves = new SaveSystem(null);
    saves.saveSettings({ muted: true });
    expect(saves.loadSettings()).toEqual(DEFAULTS);
  });

  test("changes one setting without losing the others", () => {
    const saves = new SaveSystem(createStorage());
    saves.saveSettings({ muted: true });
    saves.saveSettings({ cut: "detailed" });
    saves.saveSettings({ language: "fr" });
    expect(saves.loadSettings()).toEqual({ ...DEFAULTS, muted: true, cut: "detailed", painting: null, language: "fr" });
  });

  test("keeps other preferences when loading the former colorblind setting", () => {
    const storage = createStorage();
    storage.setItem("painted-atmospheres:settings", JSON.stringify({ colorblind: true, numberSize: "large", language: "fr" }));
    expect(new SaveSystem(storage).loadSettings()).toEqual({ ...DEFAULTS, numberSize: "large", language: "fr" });
  });

  test("ignores settings it does not know", () => {
    const storage = createStorage();
    storage.setItem("painted-atmospheres:settings", JSON.stringify({ muted: true, cut: "huge", language: "xx", numberSize: "largest", reducedMotion: "yes", developerMode: "yes" }));
    expect(new SaveSystem(storage).loadSettings()).toEqual({ ...DEFAULTS, muted: true });
  });
});
