import { cargoInputs } from "@r_masseater/msch/cargo-inputs";
import { defineConfig } from "vite-plus";

const cache = {
  input: [...(await cargoInputs({ directory: import.meta.dirname }))],
  output: [],
};

export default defineConfig({
  run: {
    tasks: {
      verify: { command: [], dependsOn: ["cargo"] },
      cargo: {
        command:
          "cargo fmt -p pod-rattle-host --check && cargo clippy -p pod-rattle-host --all-targets -- -D warnings",
        cache,
      },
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
