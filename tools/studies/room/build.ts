import { resolve } from "node:path";

const root = resolve(import.meta.dir, "../../..");
export async function buildRoom(slug: string, painting: string, parts: string[], files: string[], copy: Record<string, string>) {
  const source = resolve(import.meta.dir, "..", slug);
  const output = resolve(root, "tests/visual/pictures", slug + "-music");
  const result = await Bun.build({ entrypoints: [resolve(source, "main.ts")], target: "browser", minify: true });
  if (!result.success) throw new AggregateError(result.logs, "Unable to build " + slug + " listening room");
  await Bun.write(output + "/room.js", result.outputs[0]!);

  async function asset(path: string, name = path.split("/").at(-1)) {
    await Bun.write(output + "/" + name, Bun.file(resolve(root, path)));
  }
  const template = await Bun.file(resolve(import.meta.dir, "index.html")).text();
  await Bun.write(output + "/index.html", template.replace(/{{(\w+)}}/g, (_, field) => {
    if (!copy[field]) throw new Error("Missing listening room text for " + field);
    return copy[field];
  }));
  await asset("tools/studies/music/room.css");
  const controls = await Bun.file(resolve(import.meta.dir, "controls.css")).text();
  await Bun.write(output + "/theme.css", controls + await Bun.file(resolve(source, slug + ".css")).text());
  await asset("node_modules/@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2", "figtree.woff2");
  await asset("node_modules/@fontsource/cormorant/files/cormorant-latin-500-normal.woff2", "cormorant.woff2");
  for (const file of ["music/debussy/hall.wav", ...files]) await asset("public/audio/" + file);
  await asset("public/paintings/" + painting + "/painting.webp");
  for (const part of parts) await asset("public/paintings/" + painting + "/scene/" + part + ".webp");
  console.log("Ready at /tests/visual/pictures/" + slug + "-music/index.html");
}
