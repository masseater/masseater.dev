import { tauriAppConfig, tauriAppTasks, tauriCargoTest } from "@masseater.dev/tauri-app/vite";
import { cargoInputs } from "@r_masseater/msch/cargo-inputs";
import { Option } from "effect";
import { defineConfig, mergeConfig } from "vite-plus";

const app = tauriAppConfig({ devPort: 1440, viewport: Option.some({ width: 1280, height: 800 }) });

const crate = {
  crate: "yohaku-desktop",
  input: await cargoInputs({ directory: import.meta.dirname }),
};

export default defineConfig({
  ...mergeConfig(app, {
    optimizeDeps: { include: ["effect/crypto"] },
  }),
  run: {
    tasks: {
      ...tauriAppTasks(crate),
      "cargo-test": tauriCargoTest(crate),
      verify: { command: [], dependsOn: ["cargo", "screen"] },
      "release:windows": {
        command:
          "tauri build --bundles nsis --config src-tauri/tauri.release.conf.json && node bin/collect.ts",
        cache: false,
      },
      "release:macos": {
        command:
          "tauri build --bundles app,dmg --config src-tauri/tauri.release.conf.json && node bin/collect.ts",
        cache: false,
      },
      "release:publish": { command: "node bin/release.ts", cache: false },
      "updater-key": { command: "updater-key", cache: false },
    },
  },
});
