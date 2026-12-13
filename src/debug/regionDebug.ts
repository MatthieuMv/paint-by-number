import "@fontsource-variable/figtree";
import { loadPainting } from "../painting/loadPainting";

const BORDER_LEVEL = 10;
const COLOR_STRENGTH = 0.55;

const parameters = new URLSearchParams(location.search);
const paintingName = parameters.get("painting") ?? "starry-night";
const cut = parameters.get("cut") ?? "cosy";
const { regionMap, palette } = await loadPainting(`/paintings/${paintingName}/${cut}`);
const { layout, image } = regionMap;

const canvas = document.querySelector<HTMLCanvasElement>("#regions")!;
const colorsToggle = document.querySelector<HTMLInputElement>("#colors")!;
const numbersToggle = document.querySelector<HTMLInputElement>("#numbers")!;
const summary = document.querySelector<HTMLElement>("#summary")!;
canvas.width = layout.width;
canvas.height = layout.height;
const context = canvas.getContext("2d")!;
const rgbPalette = palette.map((color) => [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16)));

function draw(): void {
  const output = context.createImageData(layout.width, layout.height);
  for (let offset = 0; offset < image.pixels.length; offset += 4) {
    const region = image.pixels[offset]! + image.pixels[offset + 1]! * 256;
    const isBorder = image.pixels[offset + 2]! < BORDER_LEVEL;
    const rgb = rgbPalette[layout.regions[region]!.color]!;
    for (let channel = 0; channel < 3; channel++) {
      const tinted = colorsToggle.checked ? 255 + (rgb[channel]! - 255) * COLOR_STRENGTH : 255;
      output.data[offset + channel] = isBorder ? 90 : tinted;
    }
    output.data[offset + 3] = 255;
  }
  context.putImageData(output, 0, 0);
  if (!numbersToggle.checked) return;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = "#111";
  for (const region of layout.regions) {
    context.font = `600 ${Math.min(region.radius * 1.1, 40)}px "Figtree Variable", system-ui, sans-serif`;
    context.fillText(String(region.color + 1), region.label[0], region.label[1]);
  }
}

colorsToggle.addEventListener("change", draw);
numbersToggle.addEventListener("change", draw);
summary.textContent = `${layout.regions.length} regions, ${palette.length} colors, ${layout.width}×${layout.height}`;
await document.fonts.load(`600 20px "Figtree Variable"`);
draw();
