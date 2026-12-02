import { cargoInputs } from "@r_masseater/msch/cargo-inputs";
import { defineConfig } from "vite-plus";

const cache = {
  input: [...(await cargoInputs({ directory: import.meta.dirname }))],
  output: [],
  untrackedEnv: ["HTTPS_PROXY", "https_proxy", "NO_PROXY", "no_proxy", "SSL_CERT_FILE", "HF_HOME"],
};

export default defineConfig({
  run: {
    tasks: {
      verify: { command: [], dependsOn: ["cargo"] },
      cargo: {
        command:
          "cargo fmt -p roformer --check && cargo clippy -p roformer --all-targets --locked -- -D warnings",
        cache,
      },
      "cargo-test": {
        command: "cargo test -p roformer --locked",
        cache,
      },
    },
  },
});
