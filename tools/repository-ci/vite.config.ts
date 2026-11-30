import { defineConfig } from "vite-plus";

export default defineConfig({
  run: {
    tasks: {
      "deploy-failure": { command: "node bin/deploy-failure.ts", cache: false },
      "deploy-stacks": { command: "node bin/deploy-stacks.ts", cache: false },
      "find-persist-run": { command: "node bin/find-persist-run.ts", cache: false },
      "record-stage": { command: "node bin/record-stage.ts", cache: false },
      "deploy-production": { command: "node bin/deploy-production.ts", cache: false },
      "task-packages": { command: "node bin/task-packages.ts", cache: false },
      "deploy:github": { command: "node bin/zenn-publish.ts", cache: false },
    },
  },
});
