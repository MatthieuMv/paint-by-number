import { mkdir } from "node:fs/promises";
import type { Browser } from "playwright";
import type { SavedSettings } from "../../src/core/saveSystem";
import type { Cut } from "../../src/levels/level";
import { drawContactSheet, type SheetPicture } from "./contactSheet";
import { watchProblems, withBrowser } from "./gameBrowser";
import { reachGameServer } from "./gameServer";
import { admire, checkTap, freezeScene, openTitle, paintColors, settle, startPainting } from "./gameSession";

export const SCREENS = {
  phone: { width: 390, height: 844 },
  wide: { width: 1280, height: 720 },
  lying: { width: 844, height: 390 },
  tablet: { width: 820, height: 1180 },
};
export type Screen = keyof typeof SCREENS;

/** In the order of a game. A number means: after this many finished colors. "living" is the finished scene without the last words. */
export type Moment = "title" | "start" | number | "half" | "finished" | "living";

export interface PictureOrder {
  painting: string;
  screens: Screen[];
  moments: Moment[];
  /** Moments of the scene clock, in seconds: moving things are seen in several positions. */
  times: number[];
  cut?: Cut;
  comfort?: Partial<SavedSettings>;
  /** Device pixels per CSS pixel. 2 shows what a phone shows, and takes three times longer. */
  scale?: number;
  port?: number;
  folder: string;
}

export interface PictureReport {
  sheet: string;
  problems: string[];
}

const QUICK_TIMES = [12];
const FULL_TIMES = [0, 37.3];
/** `full` shows the same 16 situations as `references.ts`. */
export const PICTURE_SETS = {
  quick: { screens: ["phone", "wide"], moments: ["start", "living"], times: QUICK_TIMES },
  full: { screens: ["phone", "wide"], moments: ["title", "start", "half", "finished"], times: FULL_TIMES },
  /** How the world arrives on the screen that matters most. */
  story: { screens: ["phone"], moments: ["start", 2, 6, 12, "living"], times: QUICK_TIMES },
} satisfies Record<string, Pick<PictureOrder, "screens" | "moments" | "times">>;
export type PictureSet = keyof typeof PICTURE_SETS;

/** The heaviest settings of the settings panel, together. */
export const FULL_COMFORT: Partial<SavedSettings> = { colorblind: true, numberSize: "large", reducedMotion: true };

/** A wide screen at scale 2 is slow to draw without a graphics card. */
const PICTURE_MILLISECONDS = 180_000;
const CARD_MILLISECONDS = 6500;

async function picturesOfScreen(browser: Browser, order: PictureOrder, address: string, screen: Screen, problems: Set<string>): Promise<SheetPicture[]> {
  const viewport = SCREENS[screen];
  const page = await browser.newPage({ viewport, deviceScaleFactor: order.scale ?? 1 });
  watchProblems(page, problems);
  await openTitle(page, address, order.painting, { cut: order.cut ?? "cosy", ...order.comfort });
  const pictures: SheetPicture[] = [];
  for (const [index, moment] of order.moments.entries()) {
    if (index === 0 && moment !== "title") await startPainting(page);
    if (moment === "start") {
      if (index > 0) await startPainting(page);
      await settle(page);
    } else if (typeof moment === "number" || moment === "half") await paintColors(page, moment);
    else if (moment === "living") {
      await paintColors(page, "all");
      await admire(page);
    } else if (moment === "finished") {
      await paintColors(page, "all");
      await page.evaluate(() => (window as any).paintedAtmospheres.game.finish());
      await page.waitForTimeout(CARD_MILLISECONDS);
    }
    for (const time of order.times) {
      await freezeScene(page, time);
      await settle(page);
      const image = await page.screenshot({ timeout: PICTURE_MILLISECONDS });
      const label = [screen, typeof moment === "number" ? `${moment} colors` : moment, order.times.length > 1 ? `${time} s` : ""].filter(Boolean).join(" · ");
      await Bun.write(`${order.folder}/${label.replaceAll(" · ", "-").replaceAll(" ", "-")}.png`, image);
      pictures.push({ label, image, ...viewport });
    }
    // A real tap, like a player: the rest of the session fills regions through the code.
    if (moment === "start") await checkTap(page);
  }
  await page.close();
  return pictures;
}

/** Plays a painting in a browser, keeps every picture, and puts them all on one sheet. */
export async function takePictures(order: PictureOrder): Promise<PictureReport> {
  await mkdir(order.folder, { recursive: true });
  const problems = new Set<string>();
  const server = await reachGameServer(order.port);
  const sheet = `${order.folder}/sheet.png`;
  try {
    await withBrowser(async (browser) => {
      const rows: SheetPicture[][] = [];
      for (const screen of order.screens) rows.push(await picturesOfScreen(browser, order, server.address, screen, problems));
      await Bun.write(sheet, await drawContactSheet(browser, rows));
    });
  } finally {
    await server.stop();
  }
  return { sheet, problems: [...problems] };
}
