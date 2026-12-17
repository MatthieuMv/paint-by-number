/** Exercise the actual painting and the Web Audio output in a development build. */
import assert from "node:assert/strict";

import { withBrowser, watchProblems } from "./gameBrowser";
import { reachGameServer } from "./gameServer";
import { checkTap, openTitle, settle, startPainting, type Session } from "./gameSession";

export async function checkScore(painting: string, bank: string, recording: string,
                                 first: { cosy: number, detailed: number }, levels: (progress: number) => readonly number[],
                                 halfway = 50) {
  const server = await reachGameServer();
  try {
    await withBrowser(async browser => {
      for (const cut of ["cosy", "detailed"] as const) {
        const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
        const problems = new Set<string>();
        watchProblems(page, problems);
        const requests: string[] = [];
        page.on("request", request => requests.push(new URL(request.url()).pathname));
        await openTitle(page, server.address, painting, { muted: false, developerMode: true, cut });
        const waitForScore = () => page.waitForFunction(() =>
          (window as unknown as Session).paintedAtmospheres.game.music.score.performance !== undefined);
        const checkMix = async (progress: number) => {
          const actual = await page.evaluate(() => {
            const { score } = (window as unknown as Session).paintedAtmospheres.game.music;
            return { progress: score.progress, levels: score.performance.orchestra.targets };
          });
          assert.deepEqual(actual, { progress, levels: levels(progress) });
        };
        await startPainting(page);
        await waitForScore();
        await settle(page);
        await checkMix(0);
        assert.equal(requests.filter(path => path.endsWith("/" + bank)).length, 1);
        const level = await page.evaluate(async () => {
          // Meter only this performance, excluding the wind, title and brush.
          const { game } = (window as unknown as Session).paintedAtmospheres;
          const output: GainNode = game.music.score.performance.output;
          const analyser = output.context.createAnalyser();
          output.connect(analyser);
          const samples = new Float32Array(analyser.fftSize);
          let peak = 0;
          for (let attempt = 0; attempt < 12; attempt++) {
            await new Promise(resolve => setTimeout(resolve, 100));
            analyser.getFloatTimeDomainData(samples);
            for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
          }
          output.disconnect(analyser);
          return peak;
        });
        assert(level > .001 && level < 1);
        await checkTap(page);
        await page.click(".whole-color-button");
        await checkMix(first[cut]);
        await page.keyboard.press("m");
        const held = await page.evaluate(() => {
          const { score } = (window as unknown as Session).paintedAtmospheres.game.music;
          if (score.performance) throw new Error("Score still playing while muted");
          return score.position as number;
        });
        await page.keyboard.press("m");
        await waitForScore();
        await checkMix(first[cut]);
        assert(await page.evaluate(position => {
          const { output, origin } = (window as unknown as Session).paintedAtmospheres.game.music.score.performance;
          return output.context.currentTime - origin >= position - .01;
        }, held));
        await page.evaluate(() => {
          const { game } = (window as unknown as Session).paintedAtmospheres;
          while (game.state.finishedColorCount < game.state.colorCount / 2) game.paintWholeColor();
        });
        await checkMix(halfway);
        await page.reload();
        await page.waitForSelector(".palette:not(.is-hidden)");
        assert.equal(new URL(page.url()).searchParams.get("view"), "canvas");
        await waitForScore();
        await checkMix(halfway);
        const origin = await page.evaluate(() => {
          const { game } = (window as unknown as Session).paintedAtmospheres;
          const origin = game.music.score.performance.origin as number;
          while (!game.state.isFinished) game.paintWholeColor();
          return origin;
        });
        await page.waitForFunction(() => (window as unknown as Session).paintedAtmospheres.game.music.mood === "completion");
        await checkMix(100);
        assert.equal(await page.evaluate(() => (window as unknown as Session).paintedAtmospheres.game.music.score.performance.origin), origin);
        assert(!requests.some(path => path.includes(recording)));
        assert.deepEqual([...problems], []);
        console.log(cut, "paint, mute, resume and finish", { peak: level });
        await page.close();
      }

      // A muted launch must not download the bank. If the bank is unavailable
      // when sound is enabled, the original recording should still play.
      const muted = await browser.newPage();
      const requests: string[] = [];
      muted.on("request", request => requests.push(new URL(request.url()).pathname));
      await muted.route("**/" + bank, route => route.fulfill({ status: 503, body: "Unavailable" }));
      await openTitle(muted, server.address, painting, { muted: true });
      await startPainting(muted);
      await settle(muted);
      assert(!requests.some(path => path.includes("/audio/music/")));
      await muted.keyboard.press("m");
      await muted.waitForFunction(() =>
        (window as unknown as Session).paintedAtmospheres.game.music.score.fallback.currentPlay !== null);
      assert(requests.some(path => path.endsWith("/" + bank)));
      assert(requests.some(path => path.endsWith("/" + recording)));
      await muted.close();
      console.log("Muted launch and recording fallback passed");
    });
  } finally {
    await server.stop();
  }
}
