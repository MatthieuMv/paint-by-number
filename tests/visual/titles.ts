/**
 * The title of every painting on every kind of screen, in every language: is the canvas clear of the texts?
 * Paintings that have a card but no scene yet are measured too.
 *
 *   bun tests/visual/titles.ts [--out <folder>] [painting ...]
 */
import { mkdir } from "node:fs/promises";
import { basename, dirname, resolve } from "node:path";
import { parseArgs } from "node:util";
import type { PaintingCard } from "../../src/levels/level";
import { drawContactSheet, type SheetPicture } from "./contactSheet";
import { watchProblems, withBrowser } from "./gameBrowser";
import { reachGameServer } from "./gameServer";

const LEVELS = resolve(import.meta.dir, "../../src/levels");
const SCREENS = [[320, 568], [360, 640], [394, 719], [390, 844], [820, 1180], [844, 390], [1280, 720]] as const; // prettier-ignore
const LANGUAGES = ["en", "fr"] as const;
/** A painting that was started shows one more button. */
const STARTED = 0.4;

const { values, positionals } = parseArgs({ args: process.argv.slice(2), allowPositionals: true, options: { out: { type: "string" } } });
const known = [...new Bun.Glob("*/card.ts").scanSync(LEVELS)].map((file) => basename(dirname(file))).sort();
const paintings = positionals.length > 0 ? positionals : known;
const folder = resolve(values.out ?? `${import.meta.dir}/pictures/titles`);
await mkdir(folder, { recursive: true });

const server = await reachGameServer();
const problems = new Set<string>();
let overlaps = 0;
await withBrowser(async (browser) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  watchProblems(page, problems);
  await page.goto(server.address);
  for (const painting of paintings) {
    const rows: SheetPicture[][] = [];
    for (const language of LANGUAGES) {
      const row: SheetPicture[] = [];
      for (const [width, height] of SCREENS) {
        await page.setViewportSize({ width, height });
        const { above, below, canvasWidth, isStoryLow, keepsPlace } = await page.evaluate(
          async ([name, wanted, progress]) => {
            const [{ PaintingPage }, { TitleScreen }, { setLanguage }, cards] = await Promise.all([
              import("/src/ui/paintingPage.ts" as string),
              import("/src/ui/titleScreen.ts" as string),
              import("/src/i18n/language.ts" as string),
              import(`/src/levels/${name}/card.ts` as string),
            ]);
            setLanguage(wanted);
            const card = Object.values(cards).find(
              (value): value is PaintingCard => !!value && typeof value === "object" && "identifier" in value && value.identifier === name,
            );
            if (!card) throw new Error("Missing painting card for " + name);
            const nothing = () => undefined;
            const title = new TitleScreen(card, "cosy", { onStart: nothing, onRestart: nothing, onCut: nothing, onStory: nothing, onRetry: nothing });
            const shown = new PaintingPage({ card }, title);
            document.querySelector(".title-check")?.remove();
            const room = Object.assign(document.createElement("main"), { className: "page-turner title-check" });
            room.style.cssText = "position:fixed;inset:0;z-index:99";
            room.append(shown.element);
            document.body.append(room);
            shown.element.hidden = false;
            title.setReady(progress);
            shown.layout();
            await document.fonts.ready;
            await (shown.element.querySelector(".page-picture") as HTMLImageElement).decode();
            shown.layout();
            const box = (selector: string) => shown.element.querySelector(selector)!.getBoundingClientRect();
            const picture = box(".page-picture");
            return { above: picture.top - box(".title-name").bottom, below: box(".title-actions").top - picture.bottom, canvasWidth: picture.width, isStoryLow: !!shown.element.querySelector(".title-last-row .story-button"), keepsPlace: !!card.keepsTitlePlace };
          },
          [painting, language, STARTED] as const,
        );
        const isClear = keepsPlace || (above >= 0 && below >= 0);
        if (!isClear) overlaps += 1;
        console.log(`${isClear ? "clear  " : "OVERLAP"} ${painting} ${language} ${width}x${height}: ${above.toFixed(0)} px above, ${below.toFixed(0)} px below, canvas ${canvasWidth.toFixed(0)} px wide${isStoryLow ? ", story below" : ""}`);
        row.push({ label: `${language} ${width}x${height}`, image: await page.screenshot(), width, height });
      }
      rows.push(row);
    }
    const sheet = `${folder}/${painting}.png`;
    await Bun.write(sheet, await drawContactSheet(browser, rows));
    console.log(sheet);
  }
});
await server.stop();
for (const problem of problems) console.error(problem);
process.exit(overlaps + problems.size > 0 ? 1 : 0);
