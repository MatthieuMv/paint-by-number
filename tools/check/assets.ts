/** Packaged bytes, before transfer compression. Shared audio is counted once. */
import { MOVEMENTS } from "../../src/levels/catalog";
import { pictureSize } from "./pictureSize";

const groups = new Map<string, number>();
const paintings = new Map<string, number>();
const gallery = new Set(MOVEMENTS.map(({ paintings }) => paintings[0].card.folder));
let galleryBytes = 0;
for (const folder of gallery) {
  const preview = Bun.file(`public${folder}/gallery.webp`);
  if (pictureSize(await preview.slice(0, 32).bytes()).width !== 480) throw new Error(`Unexpected preview width for ${folder}`);
  galleryBytes += preview.size;
}
let largestScene = 0;
let total = 0;

function add(table: Map<string, number>, name: string, bytes: number): void {
  table.set(name, (table.get(name) ?? 0) + bytes);
}

for (const path of new Bun.Glob("**/*").scanSync("public")) {
  const file = Bun.file(`public/${path}`);
  const [folder, name, type, part] = path.split("/");
  total += file.size;
  if (folder === "paintings") {
    add(paintings, name!, file.size);
    add(groups, type === "scene" ? "scene" : part ?? type!, file.size);
    if (type === "scene" && /\.(webp|png)$/.test(path)) {
      const { width, height } = pictureSize(await file.slice(0, 32).bytes());
      largestScene = Math.max(largestScene, width, height);
    }
  } else add(groups, folder === "audio" ? `audio/${name}` : folder!, file.size);
}

for (const table of [paintings, groups]) {
  console.table(Object.fromEntries([...table].sort((a, b) => b[1] - a[1])));
}
console.log(`Public assets: ${total} bytes. Longest scene edge: ${largestScene}px. All wall previews: ${galleryBytes} bytes.`);
if (galleryBytes >= 400_000) throw new Error("Wall previews exceed the 400 kB budget.");
