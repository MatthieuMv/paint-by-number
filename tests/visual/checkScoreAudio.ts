/** Render the whole score and the start of the next cycle at common device rates. */
import type { Ensemble } from "../../tools/studies/room/player";
import assert from "node:assert/strict";
import { reachGameServer } from "./gameServer";
import { withBrowser } from "./gameBrowser";

export async function checkScoreAudio(modulePath: string, instrument: string, bankPath: string) {
  const server = await reachGameServer();
  try {
    await withBrowser(async browser => {
      const page = await browser.newPage();
      await page.route("**/audio-check", route => route.fulfill({ contentType: "text/html", body: "<title>Audio check</title>" }));
      await page.goto(server.address + "audio-check");
      const measurements = await page.evaluate(async ({ modulePath, instrument, bankPath }) => {
        const score = await import(modulePath);
        const duration: number = score.duration;
        const Orchestra: Ensemble = score[instrument];
        if (!Orchestra || !(duration > 0)) throw new Error("Missing performance in " + modulePath);
        const decoder = new OfflineAudioContext(2, 1, 32000);
        const bank = await decoder.decodeAudioData(await (await fetch(bankPath)).arrayBuffer());
        const room = await (await fetch("/audio/music/debussy/hall.wav")).arrayBuffer();
        const results = [];
        for (const rate of [32000, 44100, 48000]) {
          const context = new OfflineAudioContext(2, Math.ceil((duration + 3) * rate), rate);
          const hall = await context.decodeAudioData(room.slice(0));
          const bus = context.createGain();
          bus.connect(context.destination);
          const ensemble = new Orchestra(context, bank, hall, bus, 0, 0);
          ensemble.mix(100);
          ensemble.schedule(2);
          // Schedule only a few seconds ahead so the test has the same memory
          // footprint for active voices as a real session.
          for (let second = 1; second < duration + 2; second++) {
            void context.suspend(second).then(() => {
              ensemble.schedule(second + 2);
              return context.resume();
            });
          }
          const audio = await context.startRendering();
          let peak = 0, spike = 0, repeat = 0;
          for (const channel of [0, 1]) {
            const samples = audio.getChannelData(channel);
            for (let frame = 2; frame < samples.length; frame++) {
              const value = Math.abs(samples[frame]!);
              peak = Math.max(peak, value);
              if (frame > duration * rate) repeat = Math.max(repeat, value);
              // Isolated steps have a large second difference even on a quiet note.
              spike = Math.max(spike, Math.abs(samples[frame]! - 2 * samples[frame - 1]! + samples[frame - 2]!));
            }
          }
          results.push({ rate, peak, spike, repeat });
        }
        return results;
      }, { modulePath, instrument, bankPath });
      for (const result of measurements) {
        console.log(result);
        assert(result.peak < 1);
        assert(result.spike < .045);
        assert(result.repeat > .01);
      }
    });
  } finally { await server.stop(); }
}
