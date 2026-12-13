/**
 * Builds the Android test app, installs it on the phone and opens it.
 *
 *   bun run deploy:android                    the phone is already connected
 *   bun run deploy:android 100.x.x.x:port     connect first (address on the Wireless debugging screen)
 *   bun run deploy:android --live             the app loads the dev server: changes show up without a new install
 *   bun run deploy:android --build-only       only make the APK
 */
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import capacitorConfig from "../../capacitor.config";

const LIVE_URL = "https://test.moinvaziri.fr";
const ROOT = join(import.meta.dir, "../..");
const ANDROID_PROJECT = join(ROOT, "android");
const APK = join(ANDROID_PROJECT, "app/build/outputs/apk/debug/app-debug.apk");
const ANDROID_HOME = process.env.ANDROID_HOME ?? join(homedir(), "Android/Sdk");
const ADB = join(ANDROID_HOME, "platform-tools/adb");

function fail(message: string): never {
  console.error(`\n${message}`);
  process.exit(1);
}

function run(command: string[], options: { cwd?: string; env?: Record<string, string> } = {}): void {
  const { exitCode } = Bun.spawnSync(command, {
    cwd: options.cwd ?? ROOT,
    env: { ...process.env, ANDROID_HOME, ...options.env },
    stdio: ["inherit", "inherit", "inherit"],
  });
  if (exitCode !== 0) fail(`Failed: ${command.join(" ")}`);
}

function connectedPhones(): string[] {
  const output = Bun.spawnSync([ADB, "devices"]).stdout.toString();
  return output.split("\n").flatMap((line) => {
    const [serial, state] = line.split("\t");
    return serial && state === "device" ? [serial] : [];
  });
}

/** Checked before the build, so that a missing phone does not cost a whole build. */
function findPhone(address: string | undefined): string {
  if (address) Bun.spawnSync([ADB, "connect", address], { stdio: ["inherit", "inherit", "inherit"] });
  const phones = connectedPhones();
  const phone = address ? phones.find((serial) => serial === address) : phones[0];
  if (!phone) {
    fail(
      "No phone connected. On the phone, turn on Tailscale and Wireless debugging, then run:\n" +
        "  bun run deploy:android <phone Tailscale IP>:<port on the Wireless debugging screen>\n" +
        `The first time, pair it before: ${ADB} pair <phone Tailscale IP>:<pairing port>`,
    );
  }
  if (!address && phones.length > 1) fail(`Several phones are connected, choose one: ${phones.join(", ")}`);
  return phone;
}

const { values: options, positionals } = parseArgs({
  args: Bun.argv.slice(2),
  options: { live: { type: "boolean", default: false }, "build-only": { type: "boolean", default: false } },
  allowPositionals: true,
});

if (!existsSync(ADB)) fail(`No Android SDK in ${ANDROID_HOME}. See "Android" in README.md.`);
const phone = options["build-only"] ? undefined : findPhone(positionals[0]);

run(["bun", "run", "build"]);
run(["bunx", "--bun", "cap", "sync", "android"], { env: options.live ? { LIVE_URL } : {} });
run(["./gradlew", "assembleDebug", "--console=plain", "--quiet"], { cwd: ANDROID_PROJECT });
console.log(`\nBuilt ${APK}`);

if (phone) {
  run([ADB, "-s", phone, "install", "-r", APK]);
  run([ADB, "-s", phone, "shell", "am", "start", "-n", `${capacitorConfig.appId}/.MainActivity`]);
  console.log(`\nRunning on ${phone}${options.live ? `, live from ${LIVE_URL}` : ""}.`);
}
