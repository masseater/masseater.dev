import {
  failedAt,
  READ_ONLY,
  UpstreamFailed,
  toolSchemaOf,
  registeredTool,
} from "@masseater.dev/mcp-tool-call";
import type { McpServer } from "@modelcontextprotocol/server";
import { Array as Arr, DateTime, Effect, Option, Schema, String as Str, pipe } from "effect";
import { FetchHttpClient, HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";

import { runToolIn } from "#/api/index.ts";

import { AnalyticsInput, DEFAULT_DAYS } from "./analytics-input.ts";

/** @hime5 sundries.analytics-tools.query */
type Query = Readonly<{ path: Option.Option<string>; days: number }>;

/** @hime5 sundries.analytics-tools.group-query */
type GroupQuery = Readonly<{ alias: string; order: string; filter: string; label: string }>;

/** @hime5 sundries.analytics-tools.graphql-url */
const GRAPHQL_URL = "https://api.cloudflare.com/client/v4/graphql";

/** @hime5 sundries.analytics-tools.token-url */
const TOKEN_URL = "https://web-analytics-token/";

/** @hime5 sundries.analytics-tools.host */
const HOST = "masseater.dev";

/** @hime5 sundries.analytics-tools.row-limit */
const ROW_LIMIT = 100;

/** @hime5 sundries.analytics-tools.direct */
const DIRECT = "(direct)";

/** @hime5 sundries.analytics-tools.filter-type */
const FILTER_TYPE = "[RumPageloadEventsAdaptiveGroupsFilter_InputObject!]!";

/** @hime5 sundries.analytics-tools.description */
const DESCRIPTION =
  "Read masseater.dev page views and visits per path; the numbers are private, so never copy them anywhere public.";

/** @hime5 sundries.analytics-tools.input-schema */
const INPUT_SCHEMA = toolSchemaOf(AnalyticsInput);

/** @hime5 sundries.query-analytics.analytics-tools.rows */
const Rows = Schema.Array(
  Schema.Struct({ label: Schema.String, pageViews: Schema.Finite, visits: Schema.Finite }),
);

/** @hime5 sundries.analytics-tools.output-schema */
const OUTPUT_SCHEMA = toolSchemaOf(
  Schema.Struct({
    window: Schema.Struct({ datetime_geq: Schema.String, datetime_leq: Schema.String }),
    path: Schema.NullOr(Schema.String),
    byPath: Rows,
    byDay: Rows,
    referer: Rows,
    country: Rows,
  }),
);

const groups = ({ alias, order, filter, label }: GroupQuery): string =>
  `${alias}: rumPageloadEventsAdaptiveGroups(limit: ${String(ROW_LIMIT)}, orderBy: [${order}], filter: { AND: ${filter} }) { count sum { visits } dimensions { label: ${label} } }`;

/** @hime5 sundries.analytics-tools.report */
const REPORT = `query ($account: string!, $site: ${FILTER_TYPE}, $page: ${FILTER_TYPE}) {
  viewer { accounts(filter: { accountTag: $account }) {
    ${groups({ alias: "path", order: "count_DESC", filter: "$site", label: "requestPath" })}
    ${groups({ alias: "day", order: "date_ASC", filter: "$page", label: "date" })}
    ${groups({ alias: "referer", order: "count_DESC", filter: "$page", label: "refererHost" })}
    ${groups({ alias: "country", order: "count_DESC", filter: "$page", label: "countryName" })}
  } }
}`;

/** @hime5 sundries.analytics-tools.group */
const Group = Schema.Struct({
  count: Schema.Finite,
  sum: Schema.Struct({ visits: Schema.Finite }),
  dimensions: Schema.Struct({ label: Schema.String }),
});

/** @hime5 sundries.analytics-tools.groups */
const Groups = Schema.Array(Group);

/** @hime5 sundries.analytics-tools.account */
const Account = Schema.Struct({ path: Groups, day: Groups, referer: Groups, country: Groups });

/** @hime5 sundries.analytics-tools.viewer */
const Viewer = Schema.Struct({ accounts: Schema.Array(Account) });

/** @hime5 sundries.analytics-tools.data */
const Data = Schema.Struct({ viewer: Viewer });

/** @hime5 sundries.analytics-tools.graphql-errors */
const GraphqlErrors = Schema.Struct({ message: Schema.String }).pipe(Schema.Array, Schema.NullOr);

/** @hime5 sundries.analytics-tools.graphql-result */
const GraphqlResult = Schema.Struct({
  data: Schema.NullOr(Data),
  errors: Schema.optionalKey(GraphqlErrors),
});

const fail = failedAt("cloudflare web analytics");

const labelOf = (label: string): string =>
  Option.getOrElse(Option.liftPredicate(label, Str.isNonEmpty), () => DIRECT);

const rows = (
  groupRows: typeof Groups.Type,
): readonly Readonly<Record<string, string | number>>[] =>
  pipe(
    groupRows,
    Arr.map((row) => ({
      label: labelOf(row.dimensions.label),
      pageViews: row.count,
      visits: row.sum.visits,
    })),
  );

const windowOf = Effect.fn("windowOf")(function* windowOf(days: number) {
  const until = yield* DateTime.now;
  return {
    datetime_geq: until.pipe(DateTime.subtract({ days }), DateTime.formatIso),
    datetime_leq: DateTime.formatIso(until),
  };
});

/** @hime5 sundries.analytics-tools.bindings */
export type AnalyticsBindings = Readonly<{
  WEB_ANALYTICS_TOKEN: Readonly<{ fetch: (url: string) => Promise<Response> }>;
  CLOUDFLARE_ACCOUNT_ID: string;
}>;

const fetchToken = (bindings: AnalyticsBindings): Effect.Effect<string, UpstreamFailed> =>
  Effect.tryPromise({
    try: () => bindings.WEB_ANALYTICS_TOKEN.fetch(TOKEN_URL),
    catch: fail,
  }).pipe(
    Effect.flatMap((response) => Effect.tryPromise({ try: () => response.text(), catch: fail })),
  );

const messagesOf = (errors: typeof GraphqlErrors.Type | undefined): string =>
  pipe(
    errors ?? [],
    Arr.map((issue) => issue.message),
    Arr.join("; "),
  );

const readReport = Effect.fn("readReport")(function* readReport(
  bindings: AnalyticsBindings,
  query: Query,
) {
  const window = yield* windowOf(query.days);
  const site = [{ requestHost: HOST }, window];
  const page = Option.match(query.path, {
    onNone: () => site,
    onSome: (requestPath) => [...site, { requestPath }],
  });
  const token = yield* fetchToken(bindings);
  const client = yield* HttpClient.HttpClient;
  const request = HttpClientRequest.post(GRAPHQL_URL).pipe(
    HttpClientRequest.bearerToken(token),
    HttpClientRequest.bodyJsonUnsafe({
      query: REPORT,
      variables: { account: bindings.CLOUDFLARE_ACCOUNT_ID, site, page },
    }),
  );
  const { data, errors } = yield* client
    .execute(request)
    .pipe(Effect.flatMap(HttpClientResponse.schemaBodyJson(GraphqlResult)), Effect.mapError(fail));
  const account = yield* pipe(
    Option.fromNullishOr(data),
    Option.flatMap((found) => Arr.head(found.viewer.accounts)),
    Effect.fromOption,
    Effect.mapError(() =>
      UpstreamFailed.make({ service: "cloudflare web analytics", message: messagesOf(errors) }),
    ),
  );
  return {
    window,
    path: Option.getOrNull(query.path),
    byPath: rows(account.path),
    byDay: rows(account.day),
    referer: rows(account.referer),
    country: rows(account.country),
  };
});

const runHttpTool = runToolIn(FetchHttpClient.layer);

export const registerAnalyticsTools = (
  bindings: AnalyticsBindings,
): ((server: McpServer) => McpServer) =>
  registeredTool(
    {
      name: "read_web_analytics",
      description: DESCRIPTION,
      inputSchema: INPUT_SCHEMA,
      outputSchema: OUTPUT_SCHEMA,
      annotations: READ_ONLY,
    },
    (input) =>
      readReport(bindings, {
        path: Option.fromNullishOr(input.path),
        days: input.days ?? DEFAULT_DAYS,
      }).pipe(runHttpTool({ count: (report) => report.byPath.length })),
  );
