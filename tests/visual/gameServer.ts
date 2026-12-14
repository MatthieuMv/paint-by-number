import { resolve } from "node:path";
import { createServer } from "vite";

const REPOSITORY = resolve(import.meta.dir, "../..");
const HOST = "127.0.0.1";

export interface GameServer {
  address: string;
  stop(): Promise<void>;
}

async function answers(address: string): Promise<boolean> {
  return fetch(address).then(
    () => true,
    () => false,
  );
}

/** Several copies of the repository may be served at once: pictures of another one would lie. Vite only shows files of its own copy. */
async function isOurs(address: string): Promise<boolean> {
  return (await fetch(`${address}@fs${REPOSITORY}/package.json`)).ok;
}

/**
 * Uses the server that answers at this port, or starts one that ends with this process.
 * Without a port, it starts its own on a free one. `GAME_URL` names any other server.
 */
export async function reachGameServer(port?: number): Promise<GameServer> {
  const known = process.env.GAME_URL ?? (port ? `http://${HOST}:${port}/` : undefined);
  if (known && (await answers(known))) {
    if (!process.env.GAME_URL && !(await isOurs(known))) throw new Error(`Port ${port} serves another copy of the game.`);
    return { address: known, stop: async () => undefined };
  }
  if (process.env.GAME_URL) throw new Error(`Nothing answers at ${known}.`);
  // Files may change while the pictures are taken: without hot reload, every page stays what it was when it opened.
  const server = await createServer({ root: REPOSITORY, logLevel: "error", server: { host: HOST, port: port ?? 0, strictPort: port !== undefined, hmr: false, watch: null } });
  await server.listen();
  const address = server.httpServer!.address() as { port: number };
  return { address: `http://${HOST}:${address.port}/`, stop: () => server.close() };
}
