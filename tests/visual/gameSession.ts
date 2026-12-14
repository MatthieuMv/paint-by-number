import type { Page } from "playwright";
import type { SavedSettings } from "../../src/core/saveSystem";

/** What a development build shows to automated sessions. Private parts of the game are used on purpose, so nothing here is typed. */
export type Session = { paintedAtmospheres: { game: any; stage: any; gsap: any } };

/** Long enough for the interface to slide into place. */
const INTERFACE_MILLISECONDS = 700;
/** Every animation of the scene ends at once at this speed. */
const FAST_FORWARD = 60;

export async function openTitle(page: Page, address: string, painting: string, settings: Partial<SavedSettings> = {}): Promise<void> {
  const saved = JSON.stringify({ muted: true, language: "en", reducedMotion: false, ...settings });
  await page.addInitScript((value) => localStorage.setItem("painted-atmospheres:settings", value), saved);
  await page.goto(`${address}?painting=${painting}`);
  await page.waitForSelector(".painting-page.is-current .title-screen:not(.is-loading)");
  // This machine is slower than any phone: the game would lower the sharpness of every picture.
  await page.evaluate(() => void ((window as unknown as Session).paintedAtmospheres.stage.resolution.addFrame = () => false));
}

/** Stops the scene clock and the random sparks, which makes every picture repeatable. */
export async function freezeScene(page: Page, time: number): Promise<void> {
  await page.evaluate((sceneTime) => {
    const { stage } = (window as unknown as Session).paintedAtmospheres;
    Object.defineProperty(stage, "sceneTime", { get: () => sceneTime, set: () => undefined, configurable: true });
    stage.droplets.burst = stage.sparkles.burst = () => undefined;
  }, time);
}

/** The view follows the pointer a little more on every frame: on a busy machine it would still be on its way. */
export async function endLean(page: Page): Promise<void> {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const { rig } = (window as unknown as Session).paintedAtmospheres.stage;
        Object.assign(rig.lean, rig.leanTarget);
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      }),
  );
}

export async function startPainting(page: Page): Promise<void> {
  await page.click(".is-current .main-button");
}

/** Paints all regions of some colors at once, without rewards: the scene shows what they bring, in place. */
export async function paintColors(page: Page, wanted: "half" | "all" | number): Promise<void> {
  await page.evaluate((choice) => {
    const { game } = (window as unknown as Session).paintedAtmospheres;
    const isChosen = (color: number): boolean => (typeof choice === "number" ? color < choice : choice === "all" || color % 2 === 0);
    for (let color = 0; color < game.state.colorCount; color++) {
      if (!isChosen(color) || !game.state.selectColor(color)) continue;
      for (const region of game.state.wantedRegions()) game.state.fill(region);
    }
    game.showWholeState();
    if (!game.state.isFinished) game.showSelectedColor();
  }, wanted);
}

/** The finished painting in its living scene, without the last words that cover a part of it. */
export async function admire(page: Page): Promise<void> {
  await page.evaluate(() => {
    const { game } = (window as unknown as Session).paintedAtmospheres;
    game.stage.surface.selectColor(null);
    game.palette.setVisible(false);
    game.admire();
  });
}

/** Ends every animation now, instead of waiting for it on a machine that draws a few frames per second. */
export async function settle(page: Page): Promise<void> {
  await page.evaluate(
    (speed) =>
      new Promise<void>((resolve) => {
        const { globalTimeline } = (window as unknown as Session).paintedAtmospheres.gsap;
        globalTimeline.timeScale(speed);
        const check = (): void => {
          const isMoving = globalTimeline.getChildren(true, true, false).some((tween: any) => tween.repeat() !== -1 && tween.progress() < 1);
          if (isMoving) return void requestAnimationFrame(check);
          globalTimeline.timeScale(1);
          requestAnimationFrame(() => resolve());
        };
        requestAnimationFrame(check);
      }),
    FAST_FORWARD,
  );
  await endLean(page);
  await page.waitForTimeout(INTERFACE_MILLISECONDS);
}

/** The rest of a session fills regions through the code. This one goes through the screen, like a player. */
export async function checkTap(page: Page): Promise<void> {
  await page.click(".swatch");
  const place = await page.evaluate(() => {
    const { game, stage } = (window as unknown as Session).paintedAtmospheres;
    const { regions } = stage.data.regionMap.layout;
    const largest = game.state.wantedRegions().reduce((best: number, region: number) => (regions[region].radius > regions[best].radius ? region : best));
    const point = stage.surface.toWorldPoint(...regions[largest].label);
    return stage.rig.canvasToScreen(point.x, point.y) as { x: number; y: number };
  });
  await page.mouse.click(place.x, place.y);
  const painted = await page.evaluate(() => (window as unknown as Session).paintedAtmospheres.game.state.filledRegions().length as number);
  if (painted !== 1) throw new Error("A tap on the canvas paints nothing.");
}
