/** Finds the Android phones of the Tailscale network and connects adb to them. */
import { connect } from "node:net";
import { homedir } from "node:os";
import { join } from "node:path";

export const ANDROID_HOME = process.env.ANDROID_HOME ?? join(homedir(), "Android/Sdk");
export const ADB = join(ANDROID_HOME, "platform-tools/adb");

/** Wireless debugging takes a random port in this range each time it is turned on. */
const FIRST_PORT = 32768;
const LAST_PORT = 60999;
const PARALLEL_PROBES = 500;
const PROBE_TIMEOUT_MS = 2000;
const CONNECT_TIMEOUT_MS = 10_000;

export interface TailnetPhone {
  name: string;
  address: string;
  online: boolean;
}

interface TailscaleStatus {
  Peer?: Record<string, { HostName: string; OS: string; Online: boolean; TailscaleIPs?: string[] }> | null;
}

/** The serials of the phones ready for commands, from the output of `adb devices`. */
export function parseConnected(output: string): string[] {
  return output.split("\n").flatMap((line) => {
    const [serial, state] = line.trim().split("\t");
    return serial && state === "device" ? [serial] : [];
  });
}

export function parseTailnetPhones(status: TailscaleStatus): TailnetPhone[] {
  return Object.values(status.Peer ?? {}).flatMap((peer) => {
    const address = peer.TailscaleIPs?.find((ip) => ip.includes("."));
    return peer.OS === "android" && address ? [{ name: peer.HostName, address, online: peer.Online }] : [];
  });
}

export function connectedPhones(): string[] {
  return parseConnected(Bun.spawnSync([ADB, "devices"]).stdout.toString());
}

export function tailnetPhones(): TailnetPhone[] {
  const { exitCode, stdout } = Bun.spawnSync(["tailscale", "status", "--json"]);
  return exitCode === 0 ? parseTailnetPhones(JSON.parse(stdout.toString())) : [];
}

/** True when adb can use the phone at `serial` (address:port). A phone that was never paired refuses. */
export function connectPhone(serial: string): boolean {
  Bun.spawnSync([ADB, "connect", serial], { timeout: CONNECT_TIMEOUT_MS });
  if (connectedPhones().includes(serial)) return true;
  // Otherwise adb keeps it in its list as "offline".
  Bun.spawnSync([ADB, "disconnect", serial]);
  return false;
}

function isOpen(address: string, port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = connect({ host: address, port });
    const finish = (open: boolean): void => {
      socket.destroy();
      resolve(open);
    };
    socket.setTimeout(PROBE_TIMEOUT_MS, () => finish(false));
    socket.once("connect", () => finish(true));
    socket.once("error", () => finish(false));
  });
}

async function openPorts(address: string): Promise<number[]> {
  const open: number[] = [];
  let next = FIRST_PORT;
  const probe = async (): Promise<void> => {
    while (next <= LAST_PORT) {
      const port = next++;
      if (await isOpen(address, port)) open.push(port);
    }
  };
  await Promise.all(Array.from({ length: PARALLEL_PROBES }, probe));
  return open;
}

/** The serial of a phone paired before, connected again if needed. Undefined when it cannot be reached. */
export async function reachPhone(phone: TailnetPhone): Promise<string | undefined> {
  const connected = connectedPhones().find((serial) => serial.startsWith(`${phone.address}:`));
  if (connected) return connected;
  console.log(`Looking for ${phone.name} (${phone.address})...`);
  return (await openPorts(phone.address)).map((port) => `${phone.address}:${port}`).find(connectPhone);
}
