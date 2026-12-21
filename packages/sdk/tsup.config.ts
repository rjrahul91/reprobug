import { defineConfig } from "tsup";

export default defineConfig([
  {
    entry: ["src/index.ts"],
    format: ["esm", "cjs"],
    dts: true,
    clean: true,
    sourcemap: true,
    treeshake: true,
    external: ["@reprobug/replay", "rrweb"],
  },
  {
    entry: { reprobug: "src/browser.ts" },
    format: ["iife"],
    globalName: "ReproBugGlobal",
    minify: true,
    sourcemap: false,
    treeshake: true,
    noExternal: ["@reprobug/shared", "@reprobug/privacy"],
    external: ["@reprobug/replay", "rrweb"],
    define: {
      __REPROBUG_IIFE__: "true",
    },
  },
]);
