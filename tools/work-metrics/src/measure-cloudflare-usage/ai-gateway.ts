import {
  Array as Arr,
  Effect,
  Number as Num,
  Option,
  Order,
  Schema,
  String as Str,
  pipe,
} from "effect";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";

import { table } from "#/markdown.ts";
import type { Row } from "#/markdown.ts";

import type { CloudflareCredentials } from "./credentials.ts";

/** @hime5 work-metrics.ai-gateway.graphql-url */
const GRAPHQL_URL = "https://api.cloudflare.com/client/v4/graphql";

/** @hime5 work-metrics.ai-gateway.row-limit */
const ROW_LIMIT = 10_000;

/** @hime5 work-metrics.ai-gateway.no-requests */
const NO_REQUESTS = 0;

/** @hime5 work-metrics.ai-gateway.no-rate */
const NO_RATE = 0;

/** @hime5 work-metrics.ai-gateway.no-cost */
const NO_COST = 0;

/** @hime5 work-metrics.ai-gateway.percent-scale */
const PERCENT_SCALE = 100;

/** @hime5 work-metrics.ai-gateway.percent-digits */
const PERCENT_DIGITS = 1;

/** @hime5 work-metrics.ai-gateway.cost-digits */
const COST_DIGITS = 4;

/** @hime5 work-metrics.ai-gateway.unnamed */
const UNNAMED = "(none)";

/** @hime5 work-metrics.ai-gateway.key-separator */
const KEY_SEPARATOR = "\u0000";

/** @hime5 work-metrics.ai-gateway.query */
const QUERY = `query ($account: string!, $since: Date!, $until: Date!) {
  viewer {
    accounts(filter: { accountTag: $account }) {
      aiGatewayRequestsAdaptiveGroups(limit: ${String(ROW_LIMIT)}, filter: { date_geq: $since, date_leq: $until }) {
        count
        sum { cachedRequests cost }
        dimensions { gateway model }
      }
    }
  }
}`;

/** @hime5 work-metrics.ai-gateway.row */
export type AiGatewayRow = Readonly<{
  gateway: string;
  model: string;
  requests: number;
  cachedRequests: number;
  estimatedCostUsd: number;
}>;

/** @hime5 work-metrics.ai-gateway.bucket */
export type AiGatewayBucket = Readonly<{
  key: string;
  requests: number;
  cachedRequests: number;
  cacheHitRatePercent: number;
  estimatedCostUsd: number;
}>;

/** @hime5 work-metrics.ai-gateway.gateway-model-bucket */
export type AiGatewayModelBucket = Readonly<{
  gateway: string;
  model: string;
  requests: number;
  cachedRequests: number;
  cacheHitRatePercent: number;
  estimatedCostUsd: number;
}>;

/** @hime5 work-metrics.ai-gateway.report */
export type AiGatewayReport = Readonly<{
  totalRequests: number;
  totalCachedRequests: number;
  cacheHitRatePercent: number;
  totalEstimatedCostUsd: number;
  byGateway: readonly AiGatewayBucket[];
  byModel: readonly AiGatewayBucket[];
  byGatewayModel: readonly AiGatewayModelBucket[];
}>;

/** @hime5 work-metrics.ai-gateway.opt-string */
const OptionalNullableString = Schema.String.pipe(Schema.NullOr, Schema.optional);

/** @hime5 work-metrics.ai-gateway.opt-finite */
const OptionalNullableFinite = Schema.Finite.pipe(Schema.NullOr, Schema.optional);

/** @hime5 work-metrics.ai-gateway.graphql-group */
const GraphqlGroup = Schema.Struct({
  count: OptionalNullableFinite,
  sum: Schema.Struct({ cachedRequests: OptionalNullableFinite, cost: OptionalNullableFinite }),
  dimensions: Schema.Struct({ gateway: OptionalNullableString, model: OptionalNullableString }),
});

/** @hime5 work-metrics.ai-gateway.graphql-account */
const GraphqlAccount = Schema.Struct({
  aiGatewayRequestsAdaptiveGroups: Schema.Array(GraphqlGroup),
});

/** @hime5 work-metrics.ai-gateway.graphql-viewer */
const GraphqlViewer = Schema.Struct({
  viewer: Schema.Struct({ accounts: Schema.Array(GraphqlAccount) }),
});

/** @hime5 work-metrics.ai-gateway.graphql-result */
const GraphqlResult = Schema.Struct({ data: Schema.NullOr(GraphqlViewer) });

const normalizeLabel = (value: string): string =>
  Option.getOrElse(Option.liftPredicate(value, Str.isNonEmpty), () => UNNAMED);

export const toCacheHitRatePercent = (requests: number, cachedRequests: number): number => {
  if (requests > NO_REQUESTS) {
    return (cachedRequests / requests) * PERCENT_SCALE;
  }
  return NO_RATE;
};

const shownCost = (costUsd: number): number => Num.round(costUsd, COST_DIGITS);

const byBucketCostDesc = Order.flip(
  Order.mapInput(Num.Order, (bucket: AiGatewayBucket) => shownCost(bucket.estimatedCostUsd)),
);
const byBucketReqDesc = Order.flip(
  Order.mapInput(Num.Order, (bucket: AiGatewayBucket) => bucket.requests),
);
const byBucketKeyAsc = Order.mapInput(Str.Order, (bucket: AiGatewayBucket) => bucket.key);
const byBucketOrder: Order.Order<AiGatewayBucket> = Order.combine(
  byBucketCostDesc,
  Order.combine(byBucketReqDesc, byBucketKeyAsc),
);

const byModelCostDesc = Order.flip(
  Order.mapInput(Num.Order, (bucket: AiGatewayModelBucket) => shownCost(bucket.estimatedCostUsd)),
);
const byModelReqDesc = Order.flip(
  Order.mapInput(Num.Order, (bucket: AiGatewayModelBucket) => bucket.requests),
);
const byModelGatewayAsc = Order.mapInput(
  Str.Order,
  (bucket: AiGatewayModelBucket) => bucket.gateway,
);
const byModelNameAsc = Order.mapInput(Str.Order, (bucket: AiGatewayModelBucket) => bucket.model);
const byModelTieBreak = Order.combine(byModelGatewayAsc, byModelNameAsc);
const byModelOrder: Order.Order<AiGatewayModelBucket> = Order.combine(
  byModelCostDesc,
  Order.combine(byModelReqDesc, byModelTieBreak),
);

/** @hime5 work-metrics.ai-gateway.totals */
type KeyTotals = Readonly<{ requests: number; cachedRequests: number; estimatedCostUsd: number }>;

const mergeTotals = (existing: Option.Option<KeyTotals>, row: AiGatewayRow): KeyTotals =>
  Option.match(existing, {
    onNone: (): KeyTotals => ({
      requests: row.requests,
      cachedRequests: row.cachedRequests,
      estimatedCostUsd: row.estimatedCostUsd,
    }),
    onSome: (prev): KeyTotals => ({
      requests: prev.requests + row.requests,
      cachedRequests: prev.cachedRequests + row.cachedRequests,
      estimatedCostUsd: prev.estimatedCostUsd + row.estimatedCostUsd,
    }),
  });

const toKeyBucket = ([key, entry]: readonly [string, KeyTotals]): AiGatewayBucket => ({
  key,
  ...entry,
  cacheHitRatePercent: toCacheHitRatePercent(entry.requests, entry.cachedRequests),
});

const aggregateByKey =
  (selectKey: (row: AiGatewayRow) => string) =>
  (rows: readonly AiGatewayRow[]): readonly AiGatewayBucket[] => {
    const totals = new Map<string, KeyTotals>();
    for (const row of rows) {
      const key = normalizeLabel(selectKey(row));
      const existing = Option.fromNullishOr(totals.get(key));
      totals.set(key, mergeTotals(existing, row));
    }
    const buckets = pipe([...totals.entries()], Arr.map(toKeyBucket));
    return Arr.sort(buckets, byBucketOrder);
  };

/** @hime5 work-metrics.ai-gateway.model-totals */
type ModelTotals = KeyTotals & Readonly<{ gateway: string; model: string }>;

const toModelBucket = (entry: ModelTotals): AiGatewayModelBucket => ({
  ...entry,
  cacheHitRatePercent: toCacheHitRatePercent(entry.requests, entry.cachedRequests),
});

const aggregateByGatewayModel = (
  rows: readonly AiGatewayRow[],
): readonly AiGatewayModelBucket[] => {
  const totals = new Map<string, ModelTotals>();
  for (const row of rows) {
    const gateway = normalizeLabel(row.gateway);
    const model = normalizeLabel(row.model);
    const compositeKey = `${gateway}${KEY_SEPARATOR}${model}`;
    const existing = Option.fromNullishOr(totals.get(compositeKey));
    const merged = mergeTotals(existing, row);
    totals.set(compositeKey, { ...merged, gateway, model });
  }
  const buckets = pipe([...totals.values()], Arr.map(toModelBucket));
  return Arr.sort(buckets, byModelOrder);
};

export const summarizeAiGateway = (rows: readonly AiGatewayRow[]): AiGatewayReport => {
  const totalRequests = pipe(
    rows,
    Arr.map((row) => row.requests),
    Num.sumAll,
  );
  const totalCachedRequests = pipe(
    rows,
    Arr.map((row) => row.cachedRequests),
    Num.sumAll,
  );
  const totalEstimatedCostUsd = pipe(
    rows,
    Arr.map((row) => row.estimatedCostUsd),
    Num.sumAll,
  );
  return {
    totalRequests,
    totalCachedRequests,
    cacheHitRatePercent: toCacheHitRatePercent(totalRequests, totalCachedRequests),
    totalEstimatedCostUsd,
    byGateway: aggregateByKey((row) => row.gateway)(rows),
    byModel: aggregateByKey((row) => row.model)(rows),
    byGatewayModel: aggregateByGatewayModel(rows),
  };
};

const bucketRow = (bucket: AiGatewayBucket): Row => ({
  key: bucket.key,
  requests: bucket.requests,
  cachedRequests: bucket.cachedRequests,
  cacheHitRatePercent: bucket.cacheHitRatePercent.toFixed(PERCENT_DIGITS),
  estimatedCostUsd: bucket.estimatedCostUsd.toFixed(COST_DIGITS),
});

/** @hime5 work-metrics.ai-gateway.columns */
const COLUMNS: readonly string[] = [
  "key",
  "requests",
  "cachedRequests",
  "cacheHitRatePercent",
  "estimatedCostUsd",
];

export const aiGatewayMarkdown = (report: AiGatewayReport): string => {
  const gatewayRows = pipe(report.byGateway, Arr.map(bucketRow));
  const modelRows = pipe(report.byModel, Arr.map(bucketRow));
  return Arr.join(
    [
      "### AI Gateway Analytics",
      "",
      `- Requests: ${String(report.totalRequests)} (cached: ${String(report.totalCachedRequests)}, hit rate: ${report.cacheHitRatePercent.toFixed(PERCENT_DIGITS)}%)`,
      `- Estimated cost: $${report.totalEstimatedCostUsd.toFixed(COST_DIGITS)}`,
      "",
      "#### By gateway",
      "",
      table(COLUMNS)(gatewayRows),
      "",
      "#### By model",
      "",
      table(COLUMNS)(modelRows),
    ],
    "\n",
  );
};

/** @hime5 work-metrics.ai-gateway.empty-groups */
const EMPTY_GROUPS: readonly (typeof GraphqlGroup.Type)[] = [];

const fetchAiGatewayRows = Effect.fn(function* fetchAiGatewayRows({
  account,
  bearer,
  since,
  until,
}: CloudflareCredentials & Readonly<{ since: string; until: string }>) {
  const client = (yield* HttpClient.HttpClient).pipe(HttpClient.filterStatusOk);
  const request = HttpClientRequest.post(GRAPHQL_URL).pipe(
    HttpClientRequest.bearerToken(bearer),
    HttpClientRequest.bodyJsonUnsafe({ query: QUERY, variables: { account, since, until } }),
  );
  const response = yield* client.execute(request);
  const decoded = yield* HttpClientResponse.schemaBodyJson(GraphqlResult)(response);
  const groups = pipe(
    Option.fromNullishOr(decoded.data),
    Option.flatMap((data) => Arr.head(data.viewer.accounts)),
    Option.map((entry) => entry.aiGatewayRequestsAdaptiveGroups),
    Option.getOrElse(() => EMPTY_GROUPS),
  );
  return pipe(
    groups,
    Arr.map((group): AiGatewayRow => ({
      gateway: group.dimensions.gateway ?? UNNAMED,
      model: group.dimensions.model ?? UNNAMED,
      requests: group.count ?? NO_REQUESTS,
      cachedRequests: group.sum.cachedRequests ?? NO_REQUESTS,
      estimatedCostUsd: group.sum.cost ?? NO_COST,
    })),
  );
});

/** @internal */
export const readAiGatewayRows = (
  scope: CloudflareCredentials & Readonly<{ since: string; until: string }>,
): Effect.Effect<readonly AiGatewayRow[], never, HttpClient.HttpClient> =>
  fetchAiGatewayRows(scope).pipe(
    Effect.tapError((failure) => Effect.logWarning("ai_gateway.unreadable", failure)),
    Effect.orElseSucceed(() => []),
  );
