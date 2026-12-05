import { cargoInputs } from "@r_masseater/msch/cargo-inputs";
import { defineConfig } from "vite-plus";

const cache = {
  input: [
    ...(await cargoInputs({ directory: import.meta.dirname })),
    {
      pattern: "apps/portfolio/src/features/dance-stage/model/generated/track.json",
      base: "workspace" as const,
    },
  ],
  output: [],
};

export default defineConfig({
  msch: {
    fallow: {
      ignoreDependencies: ["@mediapipe/tasks-vision"],
      ignorePatterns: ["src/features/track_poses/landmark.html"],
    },
  },
  run: {
    tasks: {
      "cargo-test": {
        command: "cargo test -p seikin-dance",
        cache,
      },
      generate: {
        command: "cargo run --release -p seikin-dance --",
        cache: false,
      },
    },
  },
});
