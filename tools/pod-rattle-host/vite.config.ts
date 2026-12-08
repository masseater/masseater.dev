import { cargoInputs } from "@r_masseater/msch/cargo-inputs";
import { defineConfig } from "vite-plus";

/** @hime5 pod-rattle-host.vite.config.cache */
const cache = {
  input: [...(await cargoInputs({ directory: import.meta.dirname }))],
  output: [],
};

export default defineConfig({
  run: {
    tasks: {
      "cargo-test": {
        command: "cargo test -p pod-rattle-host",
        cache,
      },
      host: {
        command:
          'cargo run --package xtask --release -- bundle pod_rattle --release && cargo run -p pod-rattle-host -- "../../target/bundled/Pod Rattle.vst3" ../../target/pod-rattle-host',
        cache: false,
      },
    },
  },
});
