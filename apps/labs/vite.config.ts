import {
  alchemyTasks,
  deployCheckedBy,
  servesPage,
} from "@masseater.dev/cloudflare-account/run-tasks";
import { publishUpstream } from "@masseater.dev/utsushimi/vite";
import { lapse } from "@r_masseater/workers-otel/lapse";
import tailwindcss from "@tailwindcss/vite";
import { Array as Arr, Record as Rec, pipe } from "effect";
import { viteStaticCopy } from "vite-plugin-static-copy";
import { defineConfig } from "vite-plus";

import { labHeaders } from "./src/app/vite/lab-headers.ts";
import { viewTransitions } from "./src/app/vite/view-transitions.ts";
import { ASSETS_DIR, PAGES, ZONE } from "./src/shared/config/index.ts";

const [FIRST_PAGE] = PAGES;

/** @hime5 labs.vite.config.first-page-title */
const FIRST_PAGE_TITLE = "夕景カット撮影ラボ";

const pagePath = (page: string): string =>
  decodeURIComponent(new URL(`pages/${page}/index.html`, import.meta.url).pathname);

export default defineConfig({
  msch: {
    fallow: {
      ignoreDependencies: [
        "@fontsource/dela-gothic-one",
        "@fontsource/ibm-plex-mono",
        "@fontsource/shippori-mincho-b1",
        "@fontsource/zen-kaku-gothic-new",
        "@webxr-input-profiles/assets",
        "d3-array",
        "d3-polygon",
        "three",
      ],
    },
  },
  run: {
    tasks: {
      ...alchemyTasks,
      "deploy:bootstrap": deployCheckedBy({
        stage: "prod",
        checks: [servesPage({ url: `https://${ZONE}/${FIRST_PAGE}/`, marker: FIRST_PAGE_TITLE })],
      }),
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
  test: { pool: "threads", include: ["../src/**/*.test.ts"] },
  plugins: [
    lapse(),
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
