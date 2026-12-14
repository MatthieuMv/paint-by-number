import { withBrowser } from "../../tests/visual/gameBrowser";

/** Run with Bun after editing the motion study. Replay its drawing on solid
 * primaries to measure coverage independently of the color of the artwork. */
export async function buildMasks(directory: string, subject: "landscape" | "meadow" | "vineyard", steps: number) {
  await withBrowser(async (browser) => {
    const page = await browser.newPage();
    await page.addScriptTag({ path: `${directory}/${subject}.js` });
    for (const format of ["phone", "wide"] as const) {
      const encoded = await page.evaluate(async ({ format, subject, steps }) => {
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
        const studies = window as unknown as {
          vineyard: (canvas: HTMLCanvasElement, format: string, art: HTMLImageElement, undercoat: HTMLImageElement, compiling: boolean) => (progress: number) => void;
          meadow: (canvas: HTMLCanvasElement, format: string, art: HTMLImageElement, sky: HTMLImageElement) => (progress: number) => void;
          landscape: (canvas: HTMLCanvasElement, format: string, ...images: HTMLImageElement[]) => (progress: number) => void;
        };
        const canvas = document.createElement("canvas");
        const draw = subject === "vineyard"
          ? studies.vineyard(canvas, format, await primary("red"), await primary("lime"), true)
          : subject === "landscape"
          ? studies.landscape(canvas, format, await primary("black"), await primary("red"), await primary("lime"))
          : studies.meadow(canvas, format, await primary("red"), await primary("black"));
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
        if (subject === "vineyard") atlas.putImageData(previous, 0, 0);
        for (let step = 1; step <= steps; step++) {
          const samples = Array.from({ length: 5 }, (_, index) => coverage(step - 1 + (index + 1) / 6).data);
          const current = coverage(step);
          // Red and green hold coverage of the painted layers. Blue records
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
      }, { format, subject, steps });
      const bytes = await Bun.write(`${directory}/steps-${format}.png`, Buffer.from(encoded, "base64"));
      console.log(format, bytes);
    }
  });
}
