import { lapse } from "@r_masseater/workers-otel/lapse";
import { defineConfig } from "vite-plus";

export default defineConfig({ test: { isolate: false }, plugins: [lapse()] });
