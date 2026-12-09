import type { Ruleset } from "@alchemy.run/cloudflare";

/** @hime5 cloudflare-account.rate-limit.free-plan-seconds */
const FREE_PLAN_SECONDS = 10;

/** @hime5 cloudflare-account.rate-limit.requests-per-period */
const REQUESTS_PER_PERIOD = 1200;

/**
 * @hime5 cloudflare-account.rate-limit.rate-limit-rules
 * @internal
 */
export const rateLimitRules: Ruleset.Rule[] = [
  {
    description: "Block an address that floods the zone",
    expression: 'starts_with(http.request.uri.path, "/")',
    action: "block",
    ratelimit: {
      characteristics: ["cf.colo.id", "ip.src"],
      period: FREE_PLAN_SECONDS,
      requestsPerPeriod: REQUESTS_PER_PERIOD,
      mitigationTimeout: FREE_PLAN_SECONDS,
    },
  },
];
