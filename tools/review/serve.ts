/**
 * The page where a human judges the paintings of a night run, and the game, on one port.
 *
 *   bun run review --port 3001        http://<Tailscale address>:3001/review
 *
 * It builds the game first, in its own folder: building the repository again does not disturb who is playing.
 * The answers go to ~/paint-by-number-night/review-answers.json. Also: --answers <another file>, for a trial.
 */
import { homedir } from "node:os";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { build } from "vite";
import { AnswerStore } from "./answers";
import { answerRequest, type ReviewSite } from "./handler";
import { LightPictures } from "./lightPictures";
import { picturesOf, readReview } from "./reviewData";

const REPOSITORY = resolve(import.meta.dir, "../..");
const NIGHT_FOLDER = `${homedir()}/paint-by-number-night`;
const SHOTS = `${NIGHT_FOLDER}/shots`;
const DEFAULT_PORT = "3001";
const THIS_MACHINE = "127.0.0.1";

const text = { type: "string" } as const;
const { values } = parseArgs({ args: process.argv.slice(2), options: { port: text, answers: text } });
const port = Number(values.port ?? DEFAULT_PORT);
const gameFolder = `${NIGHT_FOLDER}/review/game-${port}`;

async function buildPage(): Promise<Map<string, Blob>> {
  const { outputs } = await Bun.build({ entrypoints: [`${import.meta.dir}/page/index.html`], publicPath: "/review/", minify: true });
  return new Map(outputs.map((output) => [`/review/${output.path.replace(/^\.\//, "")}`, output]));
}

async function prepare(): Promise<ReviewSite> {
  const [page] = await Promise.all([buildPage(), build({ root: REPOSITORY, logLevel: "error", build: { outDir: gameFolder, emptyOutDir: true } })]);
  const answers = new AnswerStore(values.answers ?? `${NIGHT_FOLDER}/review-answers.json`);
  return { page, answers, game: gameFolder, shots: SHOTS, lightPictures: new LightPictures(`${NIGHT_FOLDER}/review/light`) };
}

/** The address that only the user's own devices reach. */
async function tailscaleAddress(): Promise<string[]> {
  const { stdout, exitCode } = await Bun.$`tailscale ip -4`.quiet().nothrow();
  const address = stdout.toString().trim().split("\n")[0];
  if (exitCode === 0 && address) return [address];
  console.error("Tailscale does not answer: the page is only on this machine.");
  return [];
}

// The port is taken before the build, which would empty the game of a server that already runs there.
let site: Promise<ReviewSite> | undefined;
const addresses = [...(await tailscaleAddress()), THIS_MACHINE];
for (const hostname of addresses) {
  Bun.serve({
    hostname,
    port,
    fetch: async (request) => answerRequest(request, await site!),
    error: (error) => {
      console.error(error);
      return new Response(`Erreur du serveur : ${error.message}`, { status: 500 });
    },
  });
}
site = prepare();

const { lightPictures } = await site;
for (const address of addresses) console.log(`http://${address}:${port}/review`);

// The first visit, on a phone, should not wait for the lighter copies.
for (const { light } of (await readReview(SHOTS)).paintings.flatMap(picturesOf)) {
  await lightPictures.of(`${SHOTS}/${decodeURIComponent(light.slice("/pictures/".length).split("?")[0]!)}`);
}
