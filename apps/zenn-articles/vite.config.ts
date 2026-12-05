import { defineConfig } from "vite-plus";

export default defineConfig({
  msch: {
    text: { use: ["zenn"] },
    fallow: { ignorePatterns: ["**"] },
  },
});
