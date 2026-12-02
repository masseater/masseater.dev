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
          "cargo fmt -p media-notes --check && cargo clippy -p media-notes --all-targets --locked -- -D warnings",
        cache,
      },
      "cargo-test": {
        command: "cargo test -p media-notes --locked",
        cache,
      },
    },
  },
});
