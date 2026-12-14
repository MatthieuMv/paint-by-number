/** bun tests/visual/visitor.ts — check the study before taking its composition into the game. */
import assert from "node:assert/strict";
import { watchProblems, withBrowser } from "./gameBrowser";
import { reachGameServer } from "./gameServer";

const server = await reachGameServer();
try {
  await withBrowser(async (browser) => {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    const problems = new Set<string>();
    watchProblems(page, problems);
    const files: string[] = [];
    page.on("request", (request) => {
      if (/\/(visitor\/art|great-wave\/scene)\//.test(request.url())) files.push(request.url());
    });
    await page.goto(server.address + "briefs/two-skies/visitor/index.html");
    await page.waitForSelector("#play:enabled");

    // Observe the actual draw calls, including the scale on the context.
    const sizes = await page.evaluate(() => {
      const canvas = document.querySelector<HTMLCanvasElement>("#scene")!;
      const context = canvas.getContext("2d")!;
      const width = document.querySelector<HTMLInputElement>("#width")!;
      const draw = context.drawImage.bind(context);
      const samples: Record<string, number>[] = [];
      let sample: Record<string, number> = {};
      context.drawImage = ((...args: Parameters<typeof draw>) => {
        const image = args[0] as HTMLImageElement;
        const name = image.src.split("/").pop()!;
        const pixels = context.getTransform().d * Number(args.at(-1));
        sample[name] ??= pixels;
        draw(...args);
      }) as typeof draw;
      for (let pixels = 320; pixels <= 1920; pixels += 20) {
        sample = {};
        width.value = String(pixels);
        width.dispatchEvent(new Event("input"));
        samples.push(sample);
      }
      context.drawImage = draw;
      return samples;
    });
    for (const sample of sizes) {
      for (const [image, height] of Object.entries({ child: 310, server: 315, tray: 54, cup: 32, pine: 155, fuji: 88 })) {
        const ratio = sample[image + ".webp"]! / sample["thumbnail.webp"]!;
        assert.ok(Math.abs(ratio - height / (.86 * 542)) < .001, image + " changed scale");
      }
    }
    for (const count of [12, 20]) {
      await page.selectOption("#cut", String(count));
      for (let step = 0; step <= count; step++) {
        await page.locator("#step").fill(String(step));
        await page.getByText(`${step} / ${count}`, { exact: true }).waitFor();
      }
    }
    assert.equal(files.length, 15);
    assert.equal(new Set(files).size, 15);
    assert.deepEqual([...problems], []);
    console.log("The First Visitor passed at 81 widths and every step of both cuts.");
  });
} finally {
  await server.stop();
}
