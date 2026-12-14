import { mkdirSync, renameSync, statSync } from "node:fs";

/** Sheets carry small texts and fine lines: lower, they get dirty. */
const QUALITY = 86;

/** WebP copies of the pictures, made when first asked for, kept on disk, and made again when a picture changes. */
export class LightPictures {
  private readonly underWay = new Map<string, Promise<string>>();

  constructor(private readonly folder: string) {
    mkdirSync(folder, { recursive: true });
  }

  /** The copy, or the picture itself when it cannot be converted. */
  async of(picture: string): Promise<string> {
    const copy = `${this.folder}/${Bun.hash(`${picture} ${statSync(picture).mtimeMs}`).toString(16)}.webp`;
    if (await Bun.file(copy).exists()) return copy;
    const started = this.underWay.get(copy) ?? this.convert(picture, copy);
    this.underWay.set(copy, started);
    try {
      return await started;
    } catch (error) {
      console.error(`${picture} could not be made lighter: ${String(error)}`);
      return picture;
    } finally {
      this.underWay.delete(copy);
    }
  }

  private async convert(picture: string, copy: string): Promise<string> {
    const draft = `${copy}.${process.pid}`;
    await Bun.write(draft, await new Bun.Image(picture).webp({ quality: QUALITY }).bytes());
    renameSync(draft, copy);
    return copy;
  }
}
