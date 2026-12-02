import { cargoInputs } from "@r_masseater/msch/cargo-inputs";
import { defineConfig } from "vite-plus";

const cache = {
  input: [...(await cargoInputs({ directory: import.meta.dirname }))],
  output: [],
};

export default defineConfig({
  run: {
    tasks: {
      "cargo-test": {
        command: "cargo test -p desktop-shell --locked",
        cache,
      },
    },
  },
});
