import { failedAt, registeredTool, toolSchemaOf } from "@masseater.dev/mcp-tool-call";
import type { AccessOAuthRpc } from "@masseater.dev/repositories/credential-broker";
import { twilogAccounts, twilogTarget } from "@masseater.dev/repositories/oauth-targets";
import type { targetOf } from "@masseater.dev/repositories/oauth-targets";
import type { McpServer } from "@modelcontextprotocol/server";
import { Array as Arr, Context, Effect, Match, Number as Num, Option, pipe } from "effect";

import { runTool } from "#/api/index.ts";

import { decodeCursor, encodeCursor, startOf } from "./search-cursor.ts";
import type { Position } from "./search-cursor.ts";
import { SearchInput } from "./search-input.ts";
import type { SearchRequest } from "./search-input.ts";
import { SearchOutput } from "./search-output.ts";
import type { AccountOutput, SearchResult } from "./search-output.ts";
import { stopped, withToken } from "./search-step.ts";
import type { AccountSearch, Step } from "./search-step.ts";

type SiteToken = Awaited<ReturnType<AccessOAuthRpc["token"]>>;

type UpstreamFailed = ReturnType<ReturnType<typeof failedAt>>;
type OAuthTargetId = Parameters<typeof targetOf>[0];
type TwilogAccount = Parameters<typeof twilogTarget>[0];

/** @hime5 twilog-mcp.search-tools.tool */
const TOOL = "search_posts";

/** @hime5 twilog-mcp.search-tools.no-posts */
const NO_POSTS = 0;

/** @hime5 twilog-mcp.search-tools.description */
const DESCRIPTION =
  "Search the owner's X (Twitter) posts, likes and bookmarks on Twilog across all linked accounts.";

/** @hime5 twilog-mcp.search-tools.input-schema */
const INPUT_SCHEMA = toolSchemaOf(SearchInput);

/** @hime5 twilog-mcp.search-tools.output-schema */
const OUTPUT_SCHEMA = toolSchemaOf(SearchOutput);

const badCursor = failedAt("search");

const brokerFailed = failedAt("credential broker");

/** @hime5 twilog-mcp.search-posts.search-tools.token-broker */
export type TokenBroker = Readonly<{ token: (site: OAuthTargetId) => Promise<SiteToken> }>;

class Broker extends Context.Service<Broker, TokenBroker>()(
  "twilog-mcp/search-posts/search-tools/Broker",
) {}

const brokerToken = Effect.fn(function* brokerToken(account: TwilogAccount) {
  const broker = yield* Broker;
  return yield* Effect.tryPromise({
    try: (): Promise<SiteToken> => broker.token(twilogTarget(account)),
    catch: brokerFailed,
  });
});

const searchAccount = (search: AccountSearch): Effect.Effect<Step, never, Broker> =>
  brokerToken(search.position.account).pipe(
    Effect.flatMap(withToken(search)),
    Effect.catchTag("UpstreamFailed", ({ message }) =>
      Effect.succeed(stopped({ account: search.position.account, status: "failed", message })),
    ),
  );

const startsOf = (request: SearchRequest): Effect.Effect<readonly Position[], UpstreamFailed> =>
  Option.match(Option.fromNullishOr(request.cursor), {
    onNone: () =>
      Effect.succeed(pipe(request.accounts ?? twilogAccounts(), Arr.dedupe, Arr.map(startOf))),
    onSome: (cursor) =>
      Effect.fromOption(decodeCursor(cursor)).pipe(
        Effect.mapBoth({
          onFailure: () =>
            badCursor(new Error("the cursor is not valid; omit it to start from the first posts")),
          onSuccess: Arr.filter(({ account }) => (request.accounts ?? [account]).includes(account)),
        }),
      ),
  });

const cursorFor = (steps: readonly Step[]): Effect.Effect<{ readonly nextCursor?: string }> =>
  pipe(
    steps,
    Arr.map((step) => step.next),
    Arr.getSomes,
    Option.liftPredicate(Arr.isReadonlyArrayNonEmpty),
    Option.match({
      onNone: () => Effect.succeed({}),
      onSome: (positions) =>
        encodeCursor(positions).pipe(Effect.map((nextCursor) => ({ nextCursor }))),
    }),
  );

const resultOf = (step: Step): AccountOutput => step.result;

const search = (request: SearchRequest): Effect.Effect<SearchResult, UpstreamFailed, Broker> =>
  Effect.gen(function* searched() {
    const positions = yield* startsOf(request);
    const searches = pipe(
      positions,
      Arr.map((position) => searchAccount({ position, request })),
    );
    const steps = yield* Effect.all(searches, { concurrency: "unbounded" });
    const cursor = yield* cursorFor(steps);
    return { results: pipe(steps, Arr.map(resultOf)), ...cursor };
  });

const postsIn = (result: AccountOutput): number =>
  Match.value(result).pipe(
    Match.discriminator("status")("ok", ({ posts }) => posts.length),
    Match.orElse(() => NO_POSTS),
  );

const postCount = ({ results }: SearchResult): number =>
  pipe(results, Arr.map(postsIn), Num.sumAll);

export const registerSearchTools =
  (broker: TokenBroker) =>
  (server: McpServer): McpServer =>
    registeredTool(
      server,
      {
        name: TOOL,
        description: DESCRIPTION,
        inputSchema: INPUT_SCHEMA,
        outputSchema: OUTPUT_SCHEMA,
        annotations: { readOnlyHint: true, openWorldHint: true },
      },
      (input) =>
        search(input).pipe(Effect.provideService(Broker, broker), runTool({ count: postCount })),
    );
