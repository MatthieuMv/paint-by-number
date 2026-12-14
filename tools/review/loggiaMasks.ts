import { withBrowser } from "../../tests/visual/gameBrowser";

const directory = `${import.meta.dir}/../../briefs/mona-lisa-v2/loggia`;

/** Run with Bun after editing the motion study. Replay its drawing on solid
 * primaries to measure coverage independently of the color of the artwork. */
await withBrowser(async (browser) => {
  const page = await browser.newPage();
  await page.addScriptTag({ path: `${directory}/landscape.js` });
  for (const format of ["phone", "wide"] as const) {
    const encoded = await page.evaluate(async (format) => {
      const phone = format === "phone";
      const [width, height] = phone ? [852, 1846] as const : [1672, 941] as const;
      const [tileWidth, tileHeight] = phone ? [184, 400] as const : [400, 224] as const;
      const columns = 5;
      const primary = async (color: string) => {
        const image = new Image();
        image.src = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="${color}"/></svg>`);
        await image.decode();
        return image;
      };
      const { landscape } = window as unknown as {
        landscape: (canvas: HTMLCanvasElement, format: string, ...images: HTMLImageElement[]) => (progress: number) => void;
      };
      const canvas = document.createElement("canvas");
      const draw = landscape(canvas, format, await primary("black"), await primary("red"), await primary("lime"));
      const sample = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
      sample.canvas.width = tileWidth;
      sample.canvas.height = tileHeight;
      const atlas = document.createElement("canvas").getContext("2d")!;
      atlas.canvas.width = tileWidth * columns;
      atlas.canvas.height = tileHeight * columns;
      atlas.fillRect(0, 0, atlas.canvas.width, atlas.canvas.height);
      function coverage(progress: number) {
        draw(progress);
        sample.drawImage(canvas, 0, 0, tileWidth, tileHeight);
        return sample.getImageData(0, 0, tileWidth, tileHeight);
      }
      let previous = coverage(0);
      for (let step = 1; step <= 23; step++) {
        const samples = Array.from({ length: 5 }, (_, index) => coverage(step - 1 + (index + 1) / 6).data);
        const current = coverage(step);
        // Red and green hold the open valley and finished pigment. Blue records
        // when this point of the stroke arrives, from its coverage over time.
        for (let offset = 0; offset < current.data.length; offset += 4) {
          const red = current.data[offset]! - previous.data[offset]!;
          const green = current.data[offset + 1]! - previous.data[offset + 1]!;
          const channel = Math.abs(red) > Math.abs(green) ? offset : offset + 1;
          const start = previous.data[channel]!;
          const delta = current.data[channel]! - start;
          let total = 0;
          for (const sample of samples) total += sample[channel]! - start;
          current.data[offset + 2] = delta ? 255 * (1 - total / (delta * samples.length)) : 128;
        }
        atlas.putImageData(current, (step % columns) * tileWidth, Math.floor(step / columns) * tileHeight);
        previous = current;
      }
      return atlas.canvas.toDataURL("image/png").split(",")[1]!;
    }, format);
    const bytes = await Bun.write(`${directory}/steps-${format}.png`, Buffer.from(encoded, "base64"));
    console.log(format, bytes);
  }
});
