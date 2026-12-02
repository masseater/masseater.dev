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
  crate: "shirushi",
  input: await cargoInputs({ directory: import.meta.dirname }),
};

export default defineConfig({
  ...tauriAppConfig({ devPort: 1450, viewport: Option.none() }),
  run: {
    tasks: {
      ...tauriAppTasks(crate),
      "cargo-test": tauriCargoTest(crate),
      verify: { command: [], dependsOn: ["cargo", "screen"] },
      ...tauriReleaseTasks(),
    },
  },
});
