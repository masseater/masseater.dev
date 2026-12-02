import {
  tauriAppConfig,
  tauriAppTasks,
  tauriCargoTest,
  tauriReleaseTasks,
} from "@masseater.dev/tauri-app/vite";
import { cargoInputs } from "@r_masseater/msch/cargo-inputs";
import { Option } from "effect";
import { defineConfig } from "vite-plus";

const crate = {
  crate: "yogoto",
  input: await cargoInputs({ directory: import.meta.dirname }),
};

export default defineConfig({
  ...tauriAppConfig({ devPort: 1460, viewport: Option.none() }),
  run: {
    tasks: {
      ...tauriAppTasks(crate),
      "cargo-test": tauriCargoTest(crate),
      verify: { command: [], dependsOn: ["cargo", "screen"] },
      ...tauriReleaseTasks(),
      "release:windows": {
        command:
          "with-cuda --version 13.4.3 --compute-cap 80 --msvc 14.44 --runtime src-tauri/cuda -- tauri build --features cuda --config src-tauri/tauri.release.conf.json --bundles nsis && bundle-collect nsis",
        cache: false,
      },
    },
  },
});
