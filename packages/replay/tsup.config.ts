import { defineConfig } from "tsup";

export default defineConfig([
  {
    entry: ["src/index.ts"],
    format: ["esm", "cjs"],
    dts: true,
    clean: true,
    external: ["rrweb"],
  },
  {
    entry: { "reprobug-replay": "src/browser.ts" },
    format: ["iife"],
    globalName: "ReproBugReplayGlobal",
    minify: true,
    sourcemap: false,
    noExternal: ["rrweb"],
  },
]);
