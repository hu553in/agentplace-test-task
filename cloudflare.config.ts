import { bindings, defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "agentplace-test-task",
    entrypoint: "./src/index.ts",
    compatibilityDate: "2026-12-02",
    workersDev: true,
    previewUrls: false,
    env: { API_TOKEN: bindings.secret() },
    observability: { enabled: true },
  },
});
