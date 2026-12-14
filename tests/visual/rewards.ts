import type { Cut } from "../../src/levels/level";
import { shareOut } from "../../src/scene/unfolding";
import { comparePictures, type Box } from "./comparePictures";
import { withBrowser } from "./gameBrowser";
import { reachGameServer } from "./gameServer";
import { freezeScene, openTitle, settle, startPainting, type Session } from "./gameSession";

const PHONE = { width: 390, height: 844 };
/** Change of one channel, out of 255, that an eye notices in a dark scene. */
const NOTICED = 12;
/** A moment of the scene when nothing is at its starting place any more. */
const SCENE_TIME = 20;
/** The bare canvas leans a little, and its shadow is around it. */
const CANVAS_BORDER = 2;

export interface Reward {
  /** Counted from 1, in the order in which colors are finished. */
  turn: number;
  elements: readonly string[];
  pixels: number;
}

/** How much each finished color changes on a phone around the canvas, one after the other. The finale is left out: it would hide what the last color brings. */
export async function measureRewards(painting: string, cuts: readonly Cut[], elements: readonly string[], port?: number): Promise<Record<string, Reward[]>> {
  const server = await reachGameServer(port);
  const rewards: Record<string, Reward[]> = {};
  try {
    await withBrowser(async (browser) => {
      const page = await browser.newPage({ viewport: PHONE });
      for (const cut of cuts) {
        await openTitle(page, server.address, painting, { cut });
        await startPainting(page);
        await freezeScene(page, SCENE_TIME);
        await settle(page);
        const { colorCount, canvas } = await page.evaluate(() => {
          const { game, stage } = (window as unknown as Session).paintedAtmospheres;
          const [half, tall] = [5, stage.surface.height / 2];
          const corners = [-1, 1].flatMap((x) => [-1, 1].map((y) => stage.rig.canvasToScreen(x * half, y * tall) as { x: number; y: number }));
          const [across, down] = [corners.map(({ x }) => x), corners.map(({ y }) => y)];
          return { colorCount: game.state.colorCount as number, canvas: { left: Math.min(...across), right: Math.max(...across), top: Math.min(...down), bottom: Math.max(...down) } };
        });
        const ignored: Box = { left: canvas.left - CANVAS_BORDER, top: canvas.top - CANVAS_BORDER, right: canvas.right + CANVAS_BORDER, bottom: canvas.bottom + CANVAS_BORDER };
        const shares = shareOut(elements, colorCount);
        let before: Uint8Array | null = null;
        rewards[cut] = [];
        for (let finished = 0; finished <= colorCount; finished++) {
          await page.evaluate(
            ([count, total]) =>
              new Promise<void>((resolve) => {
                const { unfolding } = (window as unknown as Session).paintedAtmospheres.stage;
                unfolding.restore(count, total);
                for (const { entrance } of unfolding.finale) entrance.show(false);
                requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
              }),
            [finished, colorCount] as const,
          );
          const after: Uint8Array = await page.screenshot();
          if (before) rewards[cut].push({ turn: finished, elements: shares[finished - 1]!, pixels: (await comparePictures(before, after, NOTICED, ignored)).changed });
          before = after;
        }
      }
    });
  } finally {
    await server.stop();
  }
  return rewards;
}
