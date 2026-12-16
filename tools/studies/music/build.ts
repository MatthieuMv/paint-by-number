import { resolve } from "node:path";

const root = resolve(import.meta.dir, "../../..");
const output = resolve(root, "tests/visual/pictures/music");
const result = await Bun.build({ entrypoints: [resolve(import.meta.dir, "main.ts")], target: "browser", minify: true });
if (!result.success) throw new AggregateError(result.logs, "Unable to build listening room");
await Bun.write(output + "/room.js", result.outputs[0]!);

async function copy(path: string, name = path.split("/").at(-1)) {
  await Bun.write(output + "/" + name, Bun.file(resolve(root, path)));
}
for (const name of ["index.html", "room.css"]) await copy("tools/studies/music/" + name);
for (const name of ["piano", "harp", "cello", "viola"]) await copy("tools/studies/music/samples/" + name + ".mp3");
for (const extension of ["mp3", "mid"]) await copy("tools/studies/music/debussy/debussy." + extension);
for (const name of ["orchestra.mp3", "hall.wav"]) await copy("tools/studies/music/debussy/" + name);
await copy("public/audio/music/gymnopedie-1.mp3", "original.mp3");
await copy("public/audio/ambience/night.mp3", "wind.mp3");
await copy("public/paintings/starry-night/painting.webp");
for (const image of ["sky", "ground", "village", "cypress", "iris", "wheat", "poppies", "star", "moon", "hay", "chair"]) {
  await copy("public/paintings/starry-night/scene/" + image + ".webp");
}
await copy("node_modules/@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2", "figtree.woff2");
await copy("node_modules/@fontsource/cormorant/files/cormorant-latin-500-normal.woff2", "cormorant.woff2");
console.log("Listening room ready at /tests/visual/pictures/music/index.html");
