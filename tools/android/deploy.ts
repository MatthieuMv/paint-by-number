/**
 * Builds the Android test app, installs it on the phones and opens it.
 *
 *   bun run deploy:android                    the only phone, connected again if needed
 *   bun run deploy:android --all              every phone connected to adb or online in Tailscale
 *   bun run deploy:android 100.x.x.x:port     one phone (address on the Wireless debugging screen)
 *   bun run deploy:android --live             the app loads the dev server: changes show up without a new install
 *   bun run deploy:android --build-only       only make the APK
 *
 * A phone is paired once, see "Android" in README.md.
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import capacitorConfig from "../../capacitor.config";
import { ADB, ANDROID_HOME, connectPhone, connectedPhones, reachPhone, tailnetPhones } from "./phones";

const LIVE_URL = "https://test.moinvaziri.fr";
const INSTALL_TIMEOUT_MS = 300_000;
const ROOT = join(import.meta.dir, "../..");
const ANDROID_PROJECT = join(ROOT, "android");
const APK = join(ANDROID_PROJECT, "app/build/outputs/apk/debug/app-debug.apk");
const HELP =
  "On the phone, check that Wi-Fi, Tailscale and Wireless debugging are on, then try again.\n" +
  `A new phone must be paired once: ${ADB} pair <phone Tailscale IP>:<pairing port>`;

interface Target {
  name: string;
  /** Undefined when the phone could not be reached. */
  serial?: string;
}

function fail(message: string): never {
  console.error(`\n${message}`);
  process.exit(1);
}

function run(command: string[], options: { cwd?: string; env?: Record<string, string>; timeout?: number } = {}): boolean {
  const { exitCode } = Bun.spawnSync(command, {
    cwd: options.cwd ?? ROOT,
    env: { ...process.env, ANDROID_HOME, ...options.env },
    stdio: ["inherit", "inherit", "inherit"],
    timeout: options.timeout,
  });
  return exitCode === 0;
}

function build(live: boolean): void {
  const steps: [string[], Parameters<typeof run>[1]?][] = [
    [["bun", "run", "build"]],
    [["bunx", "--bun", "cap", "sync", "android"], { env: live ? { LIVE_URL } : {} }],
    [["./gradlew", "assembleDebug", "--console=plain", "--quiet"], { cwd: ANDROID_PROJECT }],
  ];
  for (const [command, options] of steps) if (!run(command, options)) fail(`Failed: ${command.join(" ")}`);
  console.log(`\nBuilt ${APK}`);
}

/** Every phone adb can use now, and every phone online in Tailscale. */
async function allPhones(): Promise<Target[]> {
  const phones = tailnetPhones();
  for (const { name } of phones.filter((phone) => !phone.online)) console.log(`Skipping ${name}: offline in Tailscale.`);

  const targets: Target[] = [];
  for (const phone of phones.filter((phone) => phone.online)) targets.push({ name: phone.name, serial: await reachPhone(phone) });
  const others = connectedPhones().filter((serial) => !targets.some((target) => target.serial === serial));
  return [...targets, ...others.map((serial) => ({ name: serial, serial }))];
}

async function onlyPhone(): Promise<Target[]> {
  const connected = connectedPhones();
  const phones = connected.length > 0 ? connected.map((serial): Target => ({ name: serial, serial })) : await allPhones();
  const reached = phones.filter((phone) => phone.serial);
  if (reached.length > 1) fail(`Several phones are connected. Use --all, or choose one: ${reached.map((phone) => phone.serial).join(", ")}`);
  return reached;
}

function install(serial: string): boolean {
  return (
    run([ADB, "-s", serial, "install", "-r", APK], { timeout: INSTALL_TIMEOUT_MS }) &&
    run([ADB, "-s", serial, "shell", "am", "start", "-n", `${capacitorConfig.appId}/.MainActivity`])
  );
}

const { values: options, positionals } = parseArgs({
  args: Bun.argv.slice(2),
  options: {
    all: { type: "boolean", default: false },
    live: { type: "boolean", default: false },
    "build-only": { type: "boolean", default: false },
  },
  allowPositionals: true,
});
const [address] = positionals;

if (!existsSync(ADB)) fail(`No Android SDK in ${ANDROID_HOME}. See "Android" in README.md.`);
if (options["build-only"]) {
  build(options.live);
  process.exit();
}
if (options.all && address) fail("Use either --all or the address of one phone.");

// Before the build, so that a missing phone does not cost a whole build.
let targets: Target[];
if (address) targets = connectPhone(address) ? [{ name: address, serial: address }] : [];
else targets = options.all ? await allPhones() : await onlyPhone();
if (!targets.some((target) => target.serial)) fail(`No phone could be reached. ${HELP}`);

build(options.live);
const results = targets.map(({ name, serial }) => {
  if (!serial) return { name, done: false, text: "not reached" };
  console.log(`\nInstalling on ${name}...`);
  const done = install(serial);
  return { name, done, text: done ? "installed and opened" : "install failed" };
});

console.log(`\n${options.live ? `Live from ${LIVE_URL}\n` : ""}${results.map(({ name, done, text }) => `${done ? "✓" : "✗"} ${name}: ${text}`).join("\n")}`);
if (results.some((result) => !result.done)) fail(HELP);
