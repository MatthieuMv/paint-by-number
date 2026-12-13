import { defineConfig } from "vite";

const DEV_SERVER_PORT = 3000;

export default defineConfig({
  server: {
    host: true,
    port: DEV_SERVER_PORT,
    strictPort: true,
    // Caddy serves the dev server over HTTPS on this host, for testing on a phone.
    allowedHosts: ["test.moinvaziri.fr"],
    // An Android build writes thousands of files there.
    watch: { ignored: ["**/android/**"] },
  },
  build: {
    target: "es2022",
    // Three.js alone is above the default warning limit.
    chunkSizeWarningLimit: 900,
  },
});
