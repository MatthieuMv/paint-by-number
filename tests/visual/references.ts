/**
 * Screenshots of a painting in fixed situations, to compare before and after a change.
 *
 *   bun tests/visual/references.ts save     keeps the current look as the reference
 *   bun tests/visual/references.ts compare  measures the difference with the reference
 *
 * Needs the dev server, and a Chromium in CHROMIUM_PATH when Playwright has not installed its own.
 */
import { mkdir } from "node:fs/promises";
import { chromium, type Page } from "playwright";
import { decodePng } from "../../src/painting/decodePng";

const ADDRESS = process.env.GAME_URL ?? "http://localhost:3000/";
const PAINTING = process.env.PAINTING ?? "starry-night";
const FOLDER = `${import.meta.dir}/references/${PAINTING}`;
const SCREENS = { phone: { width: 390, height: 844 }, wide: { width: 1280, height: 720 } };
/** Moments of the scene clock, so moving things are compared in several positions. */
const SCENE_TIMES = [0, 37.3];
const VISIBLE_DIFFERENCE = 6;
const SETTLE_MILLISECONDS = 3500;

type Session = { paintedAtmospheres: { game: any; stage: any } };
const mode = process.argv[2];
if (mode !== "save" && mode !== "compare") throw new Error("Say save or compare.");

/** Share of pixels that visibly changed, and the largest change of one channel. */
async function difference(before: ArrayBuffer, after: ArrayBuffer): Promise<{ share: number; largest: number }> {
  const [first, second] = await Promise.all([decodePng(before), decodePng(after)]);
  let changed = 0;
  let largest = 0;
  for (let offset = 0; offset < first.pixels.length; offset += 4) {
    const distance = Math.max(...[0, 1, 2].map((channel) => Math.abs(first.pixels[offset + channel]! - second.pixels[offset + channel]!)));
    largest = Math.max(largest, distance);
    if (distance > VISIBLE_DIFFERENCE) changed += 1;
  }
  return { share: changed / (first.pixels.length / 4), largest };
}

async function capture(page: Page, name: string): Promise<void> {
  for (const time of SCENE_TIMES) {
    await page.evaluate((sceneTime) => {
      const { stage } = (window as unknown as Session).paintedAtmospheres;
      // Stops the scene clock and the random sparks, which makes every picture repeatable.
      Object.defineProperty(stage, "sceneTime", { get: () => sceneTime, set: () => undefined, configurable: true });
      stage.droplets.burst = stage.sparkles.burst = () => undefined;
    }, time);
    await page.waitForTimeout(SETTLE_MILLISECONDS);
    const image = await page.screenshot();
    const file = `${FOLDER}/${name}-${time}.png`;
    if (mode === "save") await Bun.write(file, image);
    else {
      const { share, largest } = await difference(await Bun.file(file).arrayBuffer(), new Uint8Array(image).buffer);
      console.log(`${name} at ${time}: ${(share * 100).toFixed(3)}% changed, largest ${largest}`);
    }
  }
}

/** The rest of this script fills regions through the code. This one goes through the screen, like a player. */
async function checkTap(page: Page): Promise<void> {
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

await mkdir(FOLDER, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
for (const [screen, viewport] of Object.entries(SCREENS)) {
  const page = await browser.newPage({ viewport });
  page.on("pageerror", (error) => console.error(error.message));
  await page.addInitScript(() => localStorage.setItem("painted-atmospheres:settings", JSON.stringify({ muted: true, language: "en", reducedMotion: false })));
  await page.goto(`${ADDRESS}?painting=${PAINTING}`);
  await page.waitForSelector(".painting-page.is-current .title-screen:not(.is-loading)");
  await capture(page, `${screen}-title`);
  await page.click(".is-current .main-button");
  await capture(page, `${screen}-start`);
  await checkTap(page);
  const fill = (step: number): Promise<void> =>
    page.evaluate((every) => {
      const { game } = (window as unknown as Session).paintedAtmospheres;
      for (let color = 0; color < game.state.colorCount; color += every) {
        game.state.selectColor(color);
        for (const region of game.state.wantedRegions()) game.state.fill(region);
      }
      game.showWholeState();
      if (!game.state.isFinished) game.showSelectedColor();
    }, step);
  await fill(2);
  await capture(page, `${screen}-half`);
  await fill(1);
  await page.evaluate(() => (window as unknown as Session).paintedAtmospheres.game.finish());
  await page.waitForTimeout(9000);
  await capture(page, `${screen}-finished`);
  await page.close();
}
await browser.close();
