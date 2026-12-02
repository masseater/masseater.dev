import { cargoInputs } from "@r_masseater/msch/cargo-inputs";
import { defineConfig } from "vite-plus";

const cache = {
  input: [...(await cargoInputs({ directory: import.meta.dirname, extras: ["reference/**"] }))],
  output: [],
};

export default defineConfig({
  run: {
    tasks: {
      verify: { command: [], dependsOn: ["cargo"] },
      render: {
        command: "node bin/extract.ts && node bin/render.ts",
        cache: {
          input: [
            "bin/extract.ts",
            "bin/render.ts",
            "scenarios.json",
            { pattern: "apps/labs/pages/pod-rattle/index.html", base: "workspace" },
          ],
          output: ["generated/**", "reference/**"],
        },
      },
      cargo: {
        command:
          "cargo fmt -p pod-rattle-engine --check && cargo clippy -p pod-rattle-engine --all-targets -- -D warnings",
        dependsOn: ["render"],
        cache,
      },
      "cargo-test": {
        command:
          'cargo test -p pod-rattle-engine && GUNGRAUN_RUNNER="$PWD/../../tools/cargo-tools/target/release/gungraun-runner" cargo bench -p pod-rattle-engine --bench instructions',
        dependsOn: ["render", "@masseater.dev/cargo-tools#build"],
        cache,
      },
    },
  },
});
