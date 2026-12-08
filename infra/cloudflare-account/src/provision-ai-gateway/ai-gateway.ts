import { AI } from "@alchemy.run/cloudflare";
import { adopt } from "alchemy/AdoptPolicy";

/** @hime5 cloudflare-account.ai-gateway.default-gateway-id */
const DEFAULT_GATEWAY_ID = "default";

/** @hime5 cloudflare-account.ai-gateway.cache-days */
const CACHE_DAYS = 30;

/** @hime5 cloudflare-account.ai-gateway.seconds-per-day */
const SECONDS_PER_DAY = 86_400;

/** @hime5 cloudflare-account.ai-gateway.kept-logs */
const KEPT_LOGS = 10_000_000;

/** @hime5 cloudflare-account.ai-gateway.free-neurons-per-day */
const FREE_NEURONS_PER_DAY = 10_000;

/** @hime5 cloudflare-account.ai-gateway.cents-per-thousand-neurons */
const CENTS_PER_THOUSAND_NEURONS = 1.1;

/** @hime5 cloudflare-account.ai-gateway.neurons-per-price-unit */
const NEURONS_PER_PRICE_UNIT = 1000;

/** @hime5 cloudflare-account.ai-gateway.cents-per-dollar */
const CENTS_PER_DOLLAR = 100;

/** @hime5 cloudflare-account.ai-gateway.daily-spend-dollars */
const DAILY_SPEND_DOLLARS =
  Math.round((FREE_NEURONS_PER_DAY / NEURONS_PER_PRICE_UNIT) * CENTS_PER_THOUSAND_NEURONS) /
  CENTS_PER_DOLLAR;

/** @hime5 cloudflare-account.ai-gateway.ai-gateway */
export const aiGateway = AI.Gateway("DefaultAiGateway", {
  id: DEFAULT_GATEWAY_ID,
  isDefault: true,
  authentication: true,
  collectLogs: true,
  cacheTtl: CACHE_DAYS * SECONDS_PER_DAY,
  logManagement: KEPT_LOGS,
  logManagementStrategy: "DELETE_OLDEST",
  spendLimits: {
    enabled: true,
    rules: [{ limitType: "cost", limit: DAILY_SPEND_DOLLARS, window: "1 day" }],
  },
}).pipe(adopt(true));
