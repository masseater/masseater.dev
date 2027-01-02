import { AI } from "@alchemy.run/cloudflare";

/** @hime5 cloudflare-account.ocr-decide-gateway.gateway-id */
const GATEWAY_ID = "ocr-decide";

/** @hime5 cloudflare-account.ocr-decide-gateway.no-cache */
const NO_CACHE = 0;

/** @hime5 cloudflare-account.ocr-decide-gateway.daily-spend-dollars */
const DAILY_SPEND_DOLLARS = 10;

/** @hime5 cloudflare-account.ocr-decide-gateway.ocr-decide-gateway */
export const ocrDecideGateway = AI.Gateway("OcrDecideGateway", {
  id: GATEWAY_ID,
  authentication: true,
  collectLogs: true,
  cacheTtl: NO_CACHE,
  spendLimits: {
    enabled: true,
    rules: [{ limitType: "cost", limit: DAILY_SPEND_DOLLARS, window: "1 day" }],
  },
});
