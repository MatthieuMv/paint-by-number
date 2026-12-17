import { resolve } from "node:path";

const root = resolve(import.meta.dir, "../../..");
const output = resolve(root, "tests/visual/pictures/wave-music");
const result = await Bun.build({ entrypoints: [resolve(import.meta.dir, "main.ts")], target: "browser", minify: true });
if (!result.success) throw new AggregateError(result.logs, "Unable to build The Great Wave listening room");
await Bun.write(output + "/room.js", result.outputs[0]!);

async function copy(path: string, name = path.split("/").at(-1)) {
  await Bun.write(output + "/" + name, Bun.file(resolve(root, path)));
}
await copy("tools/studies/music/room.css");
for (const name of ["index.html", "wave.css"]) await copy("tools/studies/wave/" + name);
await copy("node_modules/@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2", "figtree.woff2");
await copy("node_modules/@fontsource/cormorant/files/cormorant-latin-500-normal.woff2", "cormorant.woff2");
for (const file of ["music/wave/veranda.mp3", "music/debussy/hall.wav", "music/koto-shore.mp3", "music/sakura.mp3", "ambience/surf.mp3"]) {
  await copy("public/audio/" + file);
}
await copy("public/paintings/great-wave/painting.webp");
for (const part of ["bay", "fuji", "pine", "sail", "plovers", "cape", "rail", "child", "server", "tray", "cup", "deck"]) {
  await copy("public/paintings/great-wave/scene/" + part + ".webp");
}
console.log("Ready at /tests/visual/pictures/wave-music/index.html");
