/**
 * Says yes or no to one painting of the game, with a line per check.
 *
 *   bun run check:painting <name> [--pictures quick|full|none] [--port <dev server>] [--out <folder of the pictures>]
 *
 * "look" is a remark that does not refuse the painting. The picture sheets still need an eye, and the sounds an ear.
 */
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { CAMERA } from "../../src/config/cameraConfig";
import { LABEL_LOOK } from "../../src/config/paintingConfig";
import { LANGUAGES } from "../../src/i18n/language";
import { findPainting, MOVEMENTS } from "../../src/levels/catalog";
import { CUTS, type Level } from "../../src/levels/level";
import type { RegionLayout } from "../../src/painting/regionMap";
import { shareOut } from "../../src/scene/unfolding";
import { FULL_COMFORT, PICTURE_SETS, takePictures, type PictureOrder } from "../../tests/visual/takePictures";
import { measureRewards } from "../../tests/visual/rewards";
import { checkAudio } from "./audioFiles";
import { pictureSize } from "./pictureSize";
import { Report } from "./report";

const REPOSITORY = resolve(import.meta.dir, "../..");
const PHONE_WIDTH = 390;
/** Pixels, on the longest side: what phones accept everywhere, and what is worth its memory. */
const LARGEST = { scene: 2048, painting: 3600, regions: 4096 };
const HEAVY_MEGABYTES = 10;
/** Memory of the pictures on the graphics card, with their smaller copies. The Starry Night takes about 130. */
const HEAVY_GRAPHICS_MEGABYTES = 200;
const BYTES_PER_PIXEL = 4 * (4 / 3);
const MEGABYTE = 1024 * 1024;
const REGION_COUNTS = { cosy: [100, 600], detailed: [400, 1800] } as const;
const MOST_COLORS = 24;
const LONGEST_STORY = 700;
/** Pixels that a finished color should change around the canvas, on a phone of 390 by 844. Less can pass unseen. */
const SMALLEST_REWARD = 1000;
/** Commons puts the width before the name of a smaller copy: the credits name the file itself. */
const COPY_WIDTH = /^\d+px-/;

const text = { type: "string" } as const;
const { values, positionals } = parseArgs({ args: process.argv.slice(2), allowPositionals: true, options: { pictures: text, port: text, out: text } });
const name = positionals[0] ?? "";
const wanted = values.pictures ?? "quick";
if (!["quick", "full", "none"].includes(wanted)) throw new Error("Pictures: quick, full or none.");

const report = new Report();
const folder = `${REPOSITORY}/public/paintings/${name}`;

function checkFiles(): boolean {
  const needed = [
    ...["painting.webp", "thumbnail.webp", "gallery.webp", "flow.png", ...CUTS.flatMap((cut) => ["regions.png", "regions.json", "palette.json"].map((file) => `${cut}/${file}`))].map((file) => `public/paintings/${name}/${file}`),
    ...["card.ts", "level.ts", "scene.ts", "elements.ts"].map((file) => `src/levels/${name}/${file}`),
    `tools/pipeline/paintings/${name}.json`,
    `briefs/${name}.md`,
  ];
  const missing = needed.filter((file) => !existsSync(`${REPOSITORY}/${file}`));
  report.check("Files", missing.map((file) => `${file} is missing`), `${needed.length} files`);
  return missing.length === 0;
}

async function checkTextures(level: Level): Promise<void> {
  const faults: string[] = [];
  let bytes = 0;
  let pixels = 0;
  for (const file of new Bun.Glob("**/*").scanSync(folder)) {
    const content = await Bun.file(`${folder}/${file}`).bytes();
    bytes += content.length;
    if (!/\.(webp|png)$/.test(file)) continue;
    const { width, height } = pictureSize(content);
    const limit = file === "painting.webp" ? LARGEST.painting : file.endsWith("regions.png") ? LARGEST.regions : LARGEST.scene;
    if (Math.max(width, height) > limit) faults.push(`${file} is ${width} x ${height}, more than ${limit}`);
    if (!file.startsWith("detailed/") && file !== "thumbnail.webp" && file !== "gallery.webp") pixels += width * height;
  }
  const sounds = [...Object.values(level.music), level.ambience, ...Object.values(level.chimes)].map((sound) => `${REPOSITORY}/public${sound}`).filter(existsSync);
  const soundBytes = sounds.reduce((sum, sound) => sum + Bun.file(sound).size, 0);
  const megabytes = (bytes + soundBytes) / MEGABYTE;
  const graphics = (pixels * BYTES_PER_PIXEL) / MEGABYTE;
  report.check("Texture sizes", faults, `${graphics.toFixed(0)} MB on the graphics card`);
  if (graphics > HEAVY_GRAPHICS_MEGABYTES) report.advise("Texture memory", [`${graphics.toFixed(0)} MB, more than ${HEAVY_GRAPHICS_MEGABYTES}`]);
  report.line(megabytes > HEAVY_MEGABYTES ? "warning" : "yes", "Weight", `${megabytes.toFixed(1)} MB, with ${(soundBytes / MEGABYTE).toFixed(1)} MB of sound`);
}

async function checkCuts(elements: readonly string[]): Promise<void> {
  report.check("Scene elements", new Set(elements).size === elements.length ? [] : ["an element is listed twice"], `${elements.length} different ones`);
  for (const cut of CUTS) {
    const { regions, width } = (await Bun.file(`${folder}/${cut}/regions.json`).json()) as RegionLayout;
    const { colors } = (await Bun.file(`${folder}/${cut}/palette.json`).json()) as { colors: string[] };
    const [fewest, most] = REGION_COUNTS[cut];
    report.check(`${cut} regions`, regions.length < fewest || regions.length > most ? [`${regions.length} instead of ${fewest} to ${most}`] : [], `${regions.length} regions, ${colors.length} colors`);
    if (colors.length > MOST_COLORS) report.advise(`${cut} colors`, [`${colors.length}, more than ${MOST_COLORS}`]);

    // The number of the smallest region, on a phone, at the closest zoom.
    const pixelsPerMapPixel = ((PHONE_WIDTH * CAMERA.fitWidthShare) / width) * CAMERA.maximumZoom;
    const numberHeight = (radius: number): number => radius * LABEL_LOOK.radiusShare * pixelsPerMapPixel;
    const smallest = Math.min(...regions.map(({ radius }) => radius));
    const unreadable = regions.filter(({ radius }) => numberHeight(radius) < LABEL_LOOK.visiblePixels).length;
    report.check(`${cut} smallest number`, unreadable > 0 ? [`${unreadable} numbers stay unreadable at the closest zoom`] : [], `${numberHeight(smallest).toFixed(1)} px high at the closest zoom on a phone`);

    const empty = shareOut(elements, colors.length).filter((share) => share.length === 0).length;
    const used = new Set(regions.map(({ color }) => color)).size;
    report.check(`${cut} rewards`, [...(empty > 0 ? [`${empty} colors bring nothing new`] : []), ...(used !== colors.length ? [`${colors.length - used} colors have no region`] : [])], "every color brings something new");
  }
}

function checkTexts({ texts }: Level): void {
  const faults = LANGUAGES.flatMap((language) =>
    Object.entries(texts[language]).flatMap(([field, value]: [string, string]) => [
      ...(value.trim() ? [] : [`${language} ${field} is empty`]),
      ...(/'|"/.test(value) ? [`${language} ${field} has straight quotes`] : []),
      ...(/todo|xxx|lorem/i.test(value) ? [`${language} ${field} is not finished`] : []),
    ]),
  );
  if (texts.en.story === texts.fr.story) faults.push("the story is not translated");
  report.check("Texts", faults, LANGUAGES.join(" and "));
  report.advise("Texts", LANGUAGES.filter((language) => texts[language].story.length > LONGEST_STORY).map((language) => `${language} story is ${texts[language].story.length} letters long`));
}

async function checkCredits({ texts }: Level): Promise<void> {
  const credits = await Bun.file(`${REPOSITORY}/CREDITS.md`).text();
  const { source_url: source } = (await Bun.file(`${REPOSITORY}/tools/pipeline/paintings/${name}.json`).json()) as { source_url: string };
  const picture = decodeURIComponent(source.split("/").at(-1)!).replace(COPY_WIDTH, "");
  const faults = [
    ...(decodeURIComponent(credits).includes(picture) ? [] : [`the picture ${picture} is not there`]),
    ...(credits.includes(`### ${texts.en.title}`) ? [] : [`no part named "### ${texts.en.title}" for the music`]),
  ];
  report.check("Credits", faults, "picture and music");
}

/** Remarks only: a small thing may be worth its color. But nobody should look for what a color brought. */
async function checkRewards(elements: readonly string[]): Promise<void> {
  const rewards = await measureRewards(name, CUTS, elements, values.port ? Number(values.port) : undefined);
  for (const cut of CUTS) {
    const weak = rewards[cut]!.filter(({ pixels }) => pixels < SMALLEST_REWARD);
    const smallest = Math.min(...rewards[cut]!.map(({ pixels }) => pixels));
    const describe = weak.map(({ turn, elements: brought, pixels }) => `color ${turn} (${brought.join(", ")}) ${pixels}`);
    report.line(weak.length > 0 ? "warning" : "yes", `${cut} rewards on a phone`, weak.length > 0 ? `fewer than ${SMALLEST_REWARD} pixels change around the canvas: ${describe.join("; ")}` : `each color changes ${smallest} pixels or more around the canvas`);
  }
}

async function takeSheets(): Promise<void> {
  const base = { painting: name, port: values.port ? Number(values.port) : undefined };
  const output = values.out ?? `${REPOSITORY}/tests/visual/pictures/${name}`;
  const orders: Record<string, Omit<PictureOrder, "folder" | "painting">> =
    wanted === "quick" ? { quick: PICTURE_SETS.quick } : { full: PICTURE_SETS.full, story: PICTURE_SETS.story, comfort: { ...PICTURE_SETS.story, moments: ["start", 6, "living"], comfort: FULL_COMFORT, cut: "detailed" } };
  for (const [title, order] of Object.entries(orders)) {
    const { sheet, problems } = await takePictures({ ...base, ...order, folder: `${output}/${title}` });
    report.check(`Browser, ${title} pictures`, problems, sheet);
  }
}

const entry = findPainting(name);
report.check("Catalog", entry ? [] : [`no painting named "${name}"`], MOVEMENTS.find(({ paintings }) => paintings.some((painting) => painting === entry))?.texts.en.name);
const isComplete = checkFiles();
if (entry && isComplete) {
  const level = await entry.loadLevel();
  const { ELEMENT_ORDER } = (await import(`${REPOSITORY}/src/levels/${name}/elements`)) as { ELEMENT_ORDER: readonly string[] };
  await checkTextures(level);
  await checkCuts(ELEMENT_ORDER);
  checkTexts(level);
  await checkCredits(level);
  await checkAudio(report, level);
  if (wanted !== "none") {
    await checkRewards(ELEMENT_ORDER);
    await takeSheets();
  }
}
console.log(report.isGood ? `\nYes: ${name} passes every check.` : `\nNo: ${name} is not ready.`);
process.exit(report.isGood ? 0 : 1);
