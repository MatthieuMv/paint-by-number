import type { Browser } from "playwright";

export interface SheetPicture {
  label: string;
  image: Buffer;
  width: number;
  height: number;
}

/** Larger sheets are shrunk by the models that look at them, and lose their details. */
const SHEET_WIDTH = 1960;
const GAP = 10;
const LABEL_HEIGHT = 22;

/** Pictures side by side, in rows of one height, each with its name. The browser does the layout. */
export async function drawContactSheet(browser: Browser, rows: SheetPicture[][]): Promise<Buffer> {
  // Every row uses the same scale, so a phone stays smaller than a wide screen.
  const widest = Math.max(...rows.map((row) => (SHEET_WIDTH - GAP * (row.length + 1)) / row.reduce((sum, { width }) => sum + width, 0)), 0);
  const html = rows
    .map((row) => {
      const scale = Math.min((SHEET_WIDTH - GAP * (row.length + 1)) / row.reduce((sum, { width }) => sum + width, 0), widest, 1);
      const cells = row.map(
        ({ label, image, width, height }) =>
          `<figure style="width:${width * scale}px"><figcaption>${label}</figcaption><img style="width:${width * scale}px;height:${height * scale}px" src="data:image/png;base64,${image.toString("base64")}"></figure>`,
      );
      return `<div>${cells.join("")}</div>`;
    })
    .join("");
  const style = `body{margin:0;padding:0 0 ${GAP}px;background:#777;width:${SHEET_WIDTH}px}div{display:flex;gap:${GAP}px;padding:${GAP}px ${GAP}px 0}figure{margin:0}figcaption{font:14px/${LABEL_HEIGHT}px sans-serif;color:#fff}img{display:block}`;
  const page = await browser.newPage({ viewport: { width: SHEET_WIDTH, height: 200 } });
  await page.setContent(`<style>${style}</style>${html}`);
  const sheet = await page.screenshot({ fullPage: true });
  await page.close();
  return sheet;
}
