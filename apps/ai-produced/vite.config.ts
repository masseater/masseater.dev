import { startHostSiteConfig } from "@masseater.dev/start-site/vite";
import { LOCKED } from "@r_masseater/msch/locked-inputs";
import { fumx } from "@r_masseater/song-format/vite";
import { Option } from "effect";
import { defineConfig, mergeConfig } from "vite-plus";

const site = startHostSiteConfig({
  locked: LOCKED.input,
  assetHeaderArgs: "--blob-workers",
  searchIndexOrigin: Option.none(),
});

export default mergeConfig(
  { ...site, test: { include: ["src/**/*.test.{ts,tsx}"] } },
  defineConfig({
    plugins: [fumx()],
    worker: { format: "es", plugins: () => [fumx()] },
    run: { tasks: { verify: { command: [], dependsOn: ["build"] } } },
  }),
);
