import { effectUiSiteConfig } from "@masseater.dev/start-site/vite";
import { lapse } from "@r_masseater/masseater-utils/lapse";
import { LOCKED } from "@r_masseater/msch/locked-inputs";
import { Option } from "effect";
import { mergeConfig } from "vite-plus";

import { BASE_PATH } from "./src/shared/config/site-base-path.ts";

export default mergeConfig(
  effectUiSiteConfig({
    locked: LOCKED.input,
    assetHeaderArgs: "",
    basePath: BASE_PATH,
    searchIndexOrigin: Option.none(),
    entry: "/src/app/entry.server.ts",
  }),
  {
    run: {
      tasks: {
        verify: { command: [], dependsOn: ["build"] },
        "deploy:data": {
          command: "alchemy deploy alchemy.data.ts --stage data --yes",
          cache: false,
        },
      },
    },
    plugins: [lapse()],
    test: { isolate: true },
  },
);
