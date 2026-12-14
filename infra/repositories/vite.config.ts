import { lapse } from "@r_masseater/workers-otel/lapse";
import { defineConfig } from "vite-plus";

export default defineConfig({
  run: {
    tasks: {
      "cloudflare-tokens": { command: "node bin/cloudflare-tokens.ts", cache: false },
      "deploy:broker": {
        command: "alchemy deploy --config alchemy.broker.ts --stage prod --yes",
        cache: false,
      },
      "deploy:tailnet": {
        command: "alchemy deploy --config alchemy.tailnet.ts --stage prod --yes",
        cache: false,
      },
      "deploy:github": {
        command: "alchemy deploy --config alchemy.github.ts --stage prod --yes",
        cache: false,
      },
      "github-token": { command: "node bin/github-token.ts", cache: false },
      "atproto-password": { command: "node bin/atproto-password.ts", cache: false },
      "private-names": { command: "node bin/private-names.ts", cache: false },
      "delete-repositories": { command: "node bin/delete-repositories.ts", cache: false },
      "delete-workers": { command: "node bin/delete-workers.ts", cache: false },
      "delete-access-policies": { command: "node bin/delete-access-policies.ts", cache: false },
      "verify-gateway-cap": { command: "node bin/verify-gateway-cap.ts", cache: false },
      "verify-issues-detection": {
        command: "node bin/verify-issues-detection.ts",
        cache: false,
      },
      "delete-secrets": { command: "node bin/delete-secrets.ts", cache: false },
      "secret-keys": { command: "node bin/secret-keys.ts", cache: false },
      "put-secret": { command: "node bin/put-secret.ts", cache: false },
    },
  },
  test: { setupFiles: ["./src/vitest.setup.ts"] },
  plugins: [lapse()],
});
