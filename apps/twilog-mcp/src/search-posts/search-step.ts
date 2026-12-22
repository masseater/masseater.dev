import type { failedAt } from "@masseater.dev/mcp-tool-call";
import type { AccessOAuthRpc } from "@masseater.dev/repositories/credential-broker";
import { Array as Arr, Effect, Match, Option, Struct, pipe } from "effect";

import type { Position } from "./search-cursor.ts";
import { DEFAULT_LIMIT } from "./search-input.ts";
import type { SearchRequest, UpstreamRequest } from "./search-input.ts";
import { conciseOf, fullOf } from "./search-output.ts";
import type { AccountOutput } from "./search-output.ts";
import type { TwilogPosts } from "./twilog-posts.ts";
import { twilogPosts } from "./twilog-upstream.ts";

type SiteToken = Awaited<ReturnType<AccessOAuthRpc["token"]>>;

type UpstreamFailed = ReturnType<ReturnType<typeof failedAt>>;

/** @hime5 twilog-mcp.search-step.step */
export type Step = Readonly<{ result: AccountOutput; next: Option.Option<Position> }>;

/** @hime5 twilog-mcp.search-step.account-search */
export type AccountSearch = Readonly<{ position: Position; request: SearchRequest }>;

/** @hime5 twilog-mcp.search-step.upstream-fields */
const UPSTREAM_FIELDS = ["keyword", "timeline", "startDate", "endDate", "includeRetweets"] as const;

/** @hime5 twilog-mcp.search-step.no-posts */
const NO_POSTS = 0;

/** @hime5 twilog-mcp.search-step.next-page */
const NEXT_PAGE = 1;

/** @hime5 twilog-mcp.search-step.post-of */
const POST_OF = { concise: conciseOf, full: fullOf };

const linkedAccount = (posts: TwilogPosts): Option.Option<string> =>
  pipe(
    posts.logs,
    Arr.findFirst((post) => post.isSelf),
    Option.map((post) => post.authorId),
  );

const moreAfter = (
  position: Position,
  posts: TwilogPosts,
  consumed: number,
): Option.Option<Position> =>
  pipe(
    Option.liftPredicate({ ...position, skip: consumed }, () => consumed < posts.logs.length),
    Option.orElse(() =>
      Option.liftPredicate(
        { account: position.account, page: position.page + NEXT_PAGE, skip: NO_POSTS },
        () => position.page < posts.meta.maxPage,
      ),
    ),
  );

const shownOf = ({ position, request }: AccountSearch, posts: TwilogPosts): Step => {
  const shown = pipe(posts.logs, Arr.drop(position.skip), Arr.take(request.limit ?? DEFAULT_LIMIT));
  return {
    result: {
      account: position.account,
      status: "ok",
      posts: pipe(shown, Arr.map(POST_OF[request.detail ?? "concise"])),
    },
    next: moreAfter(position, posts, position.skip + shown.length),
  };
};

export const stopped = (result: AccountOutput): Step => ({ result, next: Option.none() });

export const stepOf =
  (search: AccountSearch) =>
  (posts: TwilogPosts): Step =>
    pipe(
      linkedAccount(posts),
      Option.filter((linkedTo) => linkedTo !== search.position.account),
      Option.match({
        onNone: (): Step => shownOf(search, posts),
        onSome: (linkedTo): Step =>
          stopped({ account: search.position.account, status: "wrong_account", linkedTo }),
      }),
    );

const upstreamOf = ({ position, request }: AccountSearch): UpstreamRequest => ({
  ...Struct.pick(request, UPSTREAM_FIELDS),
  page: position.page,
});

export const withToken =
  (search: AccountSearch) =>
  (token: SiteToken): Effect.Effect<Step, UpstreamFailed> =>
    Match.value(token).pipe(
      Match.discriminatorsExhaustive("status")({
        ok: ({ accessToken }) =>
          twilogPosts({
            account: search.position.account,
            accessToken,
            request: upstreamOf(search),
          }).pipe(Effect.map(stepOf(search))),
        login: ({ loginUrl }) =>
          Effect.succeed(stopped({ account: search.position.account, status: "login", loginUrl })),
        failed: ({ message }) =>
          Effect.succeed(stopped({ account: search.position.account, status: "failed", message })),
      }),
    );
