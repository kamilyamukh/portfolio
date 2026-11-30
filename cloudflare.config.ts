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
    },
  }),
});
