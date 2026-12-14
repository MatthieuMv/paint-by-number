/**
 * Pictures of a painting in the game, on one contact sheet, with every error of the browser.
 *
 *   bun run pictures <painting>                       quick: phone and wide, at the start and finished
 *   bun run pictures <painting> --set full            the 16 situations of references.ts
 *   bun run pictures <painting> --set story           the phone, as the scene fills up
 *   bun run pictures <painting> --colors 2,6,12       after so many finished colors
 *   bun run pictures <painting> --comfort             colorblind mode, large numbers and reduced motion
 *
 * Also: --cut detailed, --screens phone,wide,lying,tablet, --moments title,start,2,half,living,finished, --times 0,12,
 * --scale 2, --port <dev server>, --out <folder>. Everything it needs (server, browser, libraries, turn) it finds by itself.
 */
import { parseArgs } from "node:util";
import { findPainting } from "../../src/levels/catalog";
import { CUTS, type Cut } from "../../src/levels/level";
import { FULL_COMFORT, PICTURE_SETS, SCREENS, takePictures, type Moment, type PictureSet, type Screen } from "./takePictures";

const text = { type: "string" } as const;
const { values, positionals } = parseArgs({
  args: process.argv.slice(2),
  allowPositionals: true,
  options: { set: text, colors: text, moments: text, screens: text, times: text, cut: text, scale: text, port: text, out: text, comfort: { type: "boolean" } },
});
const [painting] = positionals;
if (!painting || !findPainting(painting)) throw new Error(`Name a painting of the catalog. "${painting}" is not one.`);

const name = values.set ?? "quick";
if (!(name in PICTURE_SETS)) throw new Error(`The sets are: ${Object.keys(PICTURE_SETS).join(", ")}.`);
const set = PICTURE_SETS[name as PictureSet];

function readMoment(word: string): Moment {
  if (/^\d+$/.test(word)) return Number(word);
  if (["title", "start", "half", "finished", "living"].includes(word)) return word as Moment;
  throw new Error(`Unknown moment: ${word}`);
}

function readScreen(word: string): Screen {
  if (word in SCREENS) return word as Screen;
  throw new Error(`Unknown screen: ${word}`);
}

const asked = values.moments ?? values.colors;
const cut = CUTS.find((known) => known === values.cut) as Cut | undefined;
if (values.cut && !cut) throw new Error(`The cuts are: ${CUTS.join(", ")}.`);
const { sheet, problems } = await takePictures({
  painting,
  screens: values.screens?.split(",").map(readScreen) ?? [...set.screens],
  moments: asked?.split(",").map(readMoment) ?? [...set.moments],
  times: values.times?.split(",").map(Number) ?? [...set.times],
  cut,
  comfort: values.comfort ? FULL_COMFORT : undefined,
  scale: values.scale ? Number(values.scale) : undefined,
  port: values.port ? Number(values.port) : undefined,
  folder: values.out ?? `${import.meta.dir}/pictures/${painting}`,
});
console.log(sheet);
for (const problem of problems) console.error(problem);
process.exit(problems.length > 0 ? 1 : 0);
