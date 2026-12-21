import { alchemyTasks } from "@r_masseater/cloudflare-site/run-tasks";
import { lapse } from "@r_masseater/workers-otel/lapse";
import { defineConfig } from "vite-plus";

export default defineConfig({
  msch: { fallow: { ignoreDependencies: ["@r_masseater/web-vitals-flow"] } },
  run: {
    tasks: {
      ...alchemyTasks,
    },
  },
  plugins: [lapse()],
});
