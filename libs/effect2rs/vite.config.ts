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
          "cargo fmt -p effect2rs-conformance --check && cargo clippy -p effect2rs-conformance --all-targets -- -D warnings",
        cache,
      },
      "cargo-test": {
        command: "cargo test -p effect2rs-conformance",
        cache,
      },
    },
  },
});
