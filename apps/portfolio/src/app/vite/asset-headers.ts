import { headerLines } from "@r_masseater/masseater-utils/security-headers/static";
import { Array as Arr } from "effect";
import type { Plugin } from "vite-plus";

import { SECURITY_HEADERS } from "#/shared/config/index.ts";

const CLIENT_ENVIRONMENT = "client";

const HEADERS_FILE = Arr.join(["/*", ...headerLines(SECURITY_HEADERS), ""], "\n");

export const assetHeaders = (): Plugin => ({
  name: "asset-headers",
  apply: "build",
  generateBundle(): void {
    if (this.environment.name === CLIENT_ENVIRONMENT) {
      this.emitFile({ type: "asset", fileName: "_headers", source: HEADERS_FILE });
    }
  },
});
