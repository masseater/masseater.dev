import { alchemyTasks, deployTo } from "@masseater.dev/cloudflare-account/run-tasks";
import { publishUpstream } from "@masseater.dev/utsushimi/vite";
import tailwindcss from "@tailwindcss/vite";
import { Array as Arr, Record as Rec, pipe } from "effect";
import { viteStaticCopy } from "vite-plugin-static-copy";
import { defineConfig } from "vite-plus";

import { labHeaders } from "./src/app/vite/lab-headers.ts";
import { viewTransitions } from "./src/app/vite/view-transitions.ts";
import { ASSETS_DIR, PAGES } from "./src/shared/config/pages.ts";

const pagePath = (page: string): string =>
  decodeURIComponent(new URL(`pages/${page}/index.html`, import.meta.url).pathname);

export default defineConfig({
  run: {
    tasks: {
      ...alchemyTasks,
      "deploy:bootstrap": deployTo("prod"),
    },
  },
  root: "pages",
  publicDir: "../public",
  build: {
    outDir: "../dist",
    emptyOutDir: true,
    assetsDir: ASSETS_DIR,
    assetsInlineLimit: 0,
    rollupOptions: {
      input: pipe(
        PAGES,
        Arr.map((page): readonly [string, string] => [page, pagePath(page)]),
        Rec.fromEntries,
      ),
    },
  },
  test: { include: ["../src/**/*.test.ts"] },
  plugins: [
    tailwindcss(),
    viewTransitions(),
    labHeaders(),
    publishUpstream("utsushimi/upstream/"),
    viteStaticCopy({
      targets: [
        {
          src: "../node_modules/@webxr-input-profiles/assets/dist/profiles/generic-hand/*.glb",
          dest: "split-pad/webxr-input-profiles/dist/profiles/generic-hand",
          rename: { stripBase: true },
        },
      ],
    }),
  ],
});
