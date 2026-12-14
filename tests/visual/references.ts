/**
 * Screenshots of a painting in fixed situations, to compare before and after a change.
 *
 *   bun tests/visual/references.ts save     keeps the current look as the reference
 *   bun tests/visual/references.ts compare  measures the difference with the reference
 *
 * PAINTING names the painting. The game server is started when GAME_URL or GAME_PORT names none.
 */
import { mkdir } from "node:fs/promises";
import type { Page } from "playwright";
import { decodePng } from "../../src/painting/decodePng";
import { watchProblems, withBrowser } from "./gameBrowser";
import { reachGameServer } from "./gameServer";
import { checkTap, endLean, freezeScene, openTitle, paintColors, startPainting, type Session } from "./gameSession";

const PAINTING = process.env.PAINTING ?? "starry-night";
const FOLDER = `${import.meta.dir}/references/${PAINTING}`;
const SCREENS = { phone: { width: 390, height: 844 }, wide: { width: 1280, height: 720 } };
/** Moments of the scene clock, so moving things are compared in several positions. */
const SCENE_TIMES = [0, 37.3];
const VISIBLE_DIFFERENCE = 6;
const SETTLE_MILLISECONDS = 3500;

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
    await freezeScene(page, time);
    await page.waitForTimeout(SETTLE_MILLISECONDS);
    await endLean(page);
    const image = await page.screenshot();
    const file = `${FOLDER}/${name}-${time}.png`;
    if (mode === "save") await Bun.write(file, image);
    else {
      const { share, largest } = await difference(await Bun.file(file).arrayBuffer(), new Uint8Array(image).buffer);
      console.log(`${name} at ${time}: ${(share * 100).toFixed(3)}% changed, largest ${largest}`);
    }
  }
}

await mkdir(FOLDER, { recursive: true });
const server = await reachGameServer(Number(process.env.GAME_PORT) || undefined);
const problems = new Set<string>();
await withBrowser(async (browser) => {
  for (const [screen, viewport] of Object.entries(SCREENS)) {
    const page = await browser.newPage({ viewport });
    watchProblems(page, problems);
    await openTitle(page, server.address, PAINTING);
    await capture(page, `${screen}-title`);
    await startPainting(page);
    await capture(page, `${screen}-start`);
    await checkTap(page);
    await paintColors(page, "half");
    await capture(page, `${screen}-half`);
    await paintColors(page, "all");
    await page.evaluate(() => (window as unknown as Session).paintedAtmospheres.game.finish());
    await page.waitForTimeout(9000);
    await capture(page, `${screen}-finished`);
    await page.close();
  }
});
await server.stop();
for (const problem of problems) console.error(problem);
process.exit(problems.size > 0 ? 1 : 0);
