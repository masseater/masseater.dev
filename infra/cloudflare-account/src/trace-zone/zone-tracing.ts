import type { Ruleset } from "@alchemy.run/cloudflare";
import {
  deleteObservabilityTracingRule,
  deleteObservabilityTracingSettings,
  updateObservabilityTracingRule,
  updateObservabilityTracingSettings,
} from "@distilled.cloud/cloudflare/zones";
import type {
  UpdateObservabilityTracingRuleRequest,
  UpdateObservabilityTracingSettingsRequest,
} from "@distilled.cloud/cloudflare/zones";
import type { Input } from "alchemy";
import { succeed } from "alchemy/Provider";
import { Resource } from "alchemy/Resource";
import { Effect } from "effect";

/** @hime5 cloudflare-account.zone-tracing.zone-tracing */
const ZONE_TRACING = "MasseaterDev.ZoneTracing";

/** @hime5 cloudflare-account.zone-tracing.default-sampling-ratio */
export const DEFAULT_SAMPLING_RATIO = 0.01;

/** @hime5 cloudflare-account.zone-tracing.full */
const FULL = 1;

/** @hime5 cloudflare-account.zone-tracing.trace-verify-header */
const TRACE_VERIFY_HEADER = "x-trace-verify";

type TraceRule = UpdateObservabilityTracingRuleRequest["rules"][number];

/** @hime5 cloudflare-account.zone-tracing.verified-rule */
const VERIFIED_RULE: TraceRule = {
  action: "set_trace_settings",
  actionParameters: { samplingRatio: FULL },
  description: "Trace every request that workers-traces sends to verify a deploy",
  enabled: true,
  expression: `any(http.request.headers.names[*] == "${TRACE_VERIFY_HEADER}")`,
};

/** @hime5 cloudflare-account.zone-tracing.props */
export type ZoneTracingProps = Readonly<{ zoneId: string; samplingRatio: number }>;

/** @hime5 cloudflare-account.zone-tracing.attributes */
type ZoneTracingAttributes = Readonly<{ zoneId: string; samplingRatio: number }>;

export type ZoneTracingResource = Resource<
  typeof ZONE_TRACING,
  ZoneTracingProps,
  ZoneTracingAttributes
>;

export const ZoneTracing = Resource<ZoneTracingResource>(ZONE_TRACING);

/** @internal */
export const settingsOf = ({
  zoneId,
  samplingRatio,
}: ZoneTracingProps): UpdateObservabilityTracingSettingsRequest => ({
  zoneId,
  enabled: true,
  persist: true,
  propagationPolicy: "reject",
  forwardContext: false,
  destinations: [],
  samplingRatio,
});

/** @internal */
export const rulesOf = (zoneId: string): UpdateObservabilityTracingRuleRequest => ({
  zoneId,
  rules: [VERIFIED_RULE],
});

/**
 * @hime5 cloudflare-account.zone-tracing.zone-tracing-provider
 * @internal
 */
export const zoneTracingProvider = succeed(ZoneTracing, {
  reconcile: ({ news }) =>
    Effect.gen(function* reconcileZoneTracing() {
      yield* updateObservabilityTracingSettings(settingsOf(news));
      yield* updateObservabilityTracingRule(rulesOf(news.zoneId));
      return { zoneId: news.zoneId, samplingRatio: news.samplingRatio };
    }),
  delete: ({ output }) =>
    Effect.gen(function* deleteZoneTracing() {
      yield* deleteObservabilityTracingRule({ zoneId: output.zoneId });
      yield* deleteObservabilityTracingSettings({ zoneId: output.zoneId });
    }),
});

/** @hime5 cloudflare-account.zone-tracing.ray-server-timing */
export const RAY_SERVER_TIMING: Ruleset.Rule = {
  description: "Expose the Ray ID to the page through Server-Timing",
  expression: "true",
  action: "rewrite",
  actionParameters: {
    headers: {
      "Server-Timing": { operation: "add", expression: 'concat("cfRay;desc=", cf.ray_id)' },
    },
  },
};

export const zoneTracing = Effect.fn(function* zoneTracing(zoneId: Input<string>) {
  return yield* ZoneTracing("ZoneTracing", { zoneId, samplingRatio: DEFAULT_SAMPLING_RATIO });
});
