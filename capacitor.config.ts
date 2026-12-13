import type { CapacitorConfig } from "@capacitor/cli";

/** Set by `bun run deploy:android --live`: the app then loads the dev server instead of its own files. */
const liveUrl = process.env.LIVE_URL;

const config: CapacitorConfig = {
  appId: "fr.moinvaziri.paintedatmospheres",
  appName: "Painted Atmospheres",
  webDir: "dist",
  backgroundColor: "#1f302a",
  ...(liveUrl ? { server: { url: liveUrl } } : {}),
};

export default config;
