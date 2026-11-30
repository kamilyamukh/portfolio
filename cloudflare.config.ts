import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "kmukh",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-11-30",
    // The only addresses: kmukh.me and www.kmukh.me (Custom Domains; a zone redirect sends www to the apex).
    domains: ["kmukh.me", "www.kmukh.me"],
    workersDev: false,
    previewUrls: false,
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      VINEXT_KV_CACHE: bindings.kv(),
      // Jarvis: RA Outreach OAuth issuer and MCP endpoint (public URLs). Secrets are set with
      // `npx wrangler secret put <NAME> --name kmukh`: PERPLEXITY_API_KEY, FISH_API_KEY, FISH_VOICE_ID,
      // JARVIS_PASSWORD, JARVIS_SECRET.
      RA_ISSUER: bindings.text("https://ra.kamilya.love"),
      RA_MCP_URL: bindings.text("https://ra.kamilya.love/mcp"),
    },
  }),
});
