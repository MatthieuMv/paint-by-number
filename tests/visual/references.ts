/**
 * Screenshots of a painting in fixed situations, to compare before and after a change.
 *
 *   bun tests/visual/references.ts save     keeps the current look as the reference
 *   bun tests/visual/references.ts compare  measures the difference with the reference
 *
 * PAINTING names the painting, REFERENCES another folder for the pictures. "compare" ends with an error when something changed, and keeps the new picture in "changed". The game server is started when GAME_URL or GAME_PORT names none.
 */
import { mkdir } from "node:fs/promises";
import type { Page } from "playwright";
import { comparePictures, type Box } from "./comparePictures";
import { watchProblems, withBrowser } from "./gameBrowser";
import { reachGameServer } from "./gameServer";
import { checkTap, endLean, freezeScene, openTitle, paintColors, settle, startPainting, type Session } from "./gameSession";

const PAINTING = process.env.PAINTING ?? "starry-night";
const FOLDER = `${process.env.REFERENCES ?? `${import.meta.dir}/references`}/${PAINTING}`;
const SCREENS = { phone: { width: 390, height: 844 }, wide: { width: 1280, height: 720 } };
/** Moments of the scene clock, so moving things are compared in several positions. */
const SCENE_TIMES = [0, 37.3];
const VISIBLE_DIFFERENCE = 6;
const STEADY_MILLISECONDS = 400;
const STEADY_ATTEMPTS = 60;
const RING_MARGIN = 4;

const mode = process.argv[2];
if (mode !== "save" && mode !== "compare") throw new Error("Say save or compare.");

/** The same picture twice in a row: nothing moves any more, however slow the machine is. */
async function steadyPicture(page: Page): Promise<Uint8Array> {
  let previous = await page.screenshot();
  for (let attempt = 0; attempt < STEADY_ATTEMPTS; attempt++) {
    await page.waitForTimeout(STEADY_MILLISECONDS);
    await endLean(page);
    const picture = await page.screenshot();
    if (picture.equals(previous)) return picture;
    previous = picture;
  }
  console.error("The picture never came to rest.");
  return previous;
}

/** A full progress ring keeps the soft edge of the last step of its transition, so it differs between two runs of the same game. */
async function progressRing(page: Page): Promise<Box> {
  const { x, y, width, height } = (await page.locator(".back-button").first().boundingBox())!;
  return { left: x - RING_MARGIN, top: y - RING_MARGIN, right: x + width + RING_MARGIN, bottom: y + height + RING_MARGIN };
}

let differences = 0;

async function capture(page: Page, name: string, ignored?: Box): Promise<void> {
  for (const time of SCENE_TIMES) {
    await freezeScene(page, time);
    await settle(page);
    const image = await steadyPicture(page);
    const file = `${FOLDER}/${name}-${time}.png`;
    if (mode === "save") {
      await Bun.write(file, image);
      continue;
    }
    const { share, largest } = await comparePictures(await Bun.file(file).bytes(), image, VISIBLE_DIFFERENCE, ignored);
    if (share > 0) {
      differences += 1;
      await Bun.write(`${FOLDER}/changed/${name}-${time}.png`, image);
    }
    console.log(`${name} at ${time}: ${(share * 100).toFixed(3)}% changed, largest ${largest}`);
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
    await capture(page, `${screen}-finished`, await progressRing(page));
    await page.close();
  }
});
await server.stop();
for (const problem of problems) console.error(problem);
process.exit(problems.size + differences > 0 ? 1 : 0);
