import { Effect, Option, pipe } from "effect";

import { admits } from "#/features/admit-key/index.ts";
import { putBatch } from "#/features/keep-batches/index.ts";
import { putOtlp } from "#/features/keep-otlp/index.ts";
import { relayDecision } from "#/features/relay-decisions/index.ts";
import { KeyDigest } from "#/shared/config/index.ts";
import { BatchStore } from "#/shared/lib/batch-store.ts";
import { STATUS, status } from "#/shared/lib/responses.ts";

const PUT_ROUTE = /^\/v1\/batches\/(?<session>[A-Za-z0-9_-]{1,100})\/(?<sequence>[0-9]{1,15})$/u;
const DECISION_ROUTE =
  /^\/v1\/decisions\/accounts\/[A-Za-z0-9_-]{1,100}\/ai\/run\/(?<model>@cf\/cloudflare\/clef(?:-flash)?)$/u;
const OTLP_ROUTE = /^\/v1\/(?<signal>traces|logs|metrics)$/u;
const UNKNOWN_CALLER = "unknown";
const NO_PREFIX = "";

export type Handled = Effect.Effect<Response, never, BatchStore>;

const groupsOf = (pattern: RegExp, path: string): Option.Option<Record<string, string>> =>
  pipe(
    Option.fromNullishOr(pattern.exec(path)),
    Option.flatMapNullishOr((matched) => matched.groups),
  );

const answer = (code: number): Handled => Effect.succeed(status(code));

const OTLP_CALLER = "otlp";

const exported = Effect.fn("routes.exported")(function* exported(request: Request, signal: string) {
  const { OTLP_LIMITER } = yield* BatchStore;
  const outcome = yield* Effect.promise(() => OTLP_LIMITER.limit({ key: OTLP_CALLER }));
  if (!outcome.success) {
    return status(STATUS.tooMany);
  }
  return yield* putOtlp(request, signal);
});

const otlp = (request: Request): Option.Option<Handled> =>
  pipe(
    groupsOf(OTLP_ROUTE, new URL(request.url).pathname),
    Option.filter(() => request.method === "POST"),
    Option.map((groups) => exported(request, groups["signal"] ?? NO_PREFIX)),
  );

const decision = (request: Request, path: string): Option.Option<Handled> =>
  pipe(
    groupsOf(DECISION_ROUTE, path),
    Option.filter(() => request.method === "POST"),
    Option.map((groups) => relayDecision(request, groups["model"] ?? NO_PREFIX)),
  );

const handled = (request: Request): Handled => {
  const url = new URL(request.url);
  const relayed = decision(request, url.pathname);
  if (Option.isSome(relayed)) {
    return relayed.value;
  }
  return Option.match(
    Option.filter(groupsOf(PUT_ROUTE, url.pathname), () => request.method === "PUT"),
    {
      onNone: () => answer(STATUS.notFound),
      onSome: (groups) =>
        putBatch(request, groups["session"] ?? NO_PREFIX, groups["sequence"] ?? NO_PREFIX),
    },
  );
};

const flooded = Effect.fn("routes.flooded")(function* flooded(request: Request) {
  const { LIMITER } = yield* BatchStore;
  const caller = request.headers.get("cf-connecting-ip") ?? UNKNOWN_CALLER;
  const outcome = yield* Effect.promise(() => LIMITER.limit({ key: caller }));
  return !outcome.success;
});

const keyed = Effect.fn("routes.keyed")(function* keyed(request: Request) {
  const over = yield* flooded(request);
  if (over) {
    return status(STATUS.tooMany);
  }
  const expected = yield* KeyDigest;
  const admitted = yield* admits(request, expected);
  if (!admitted) {
    return status(STATUS.unauthorized);
  }
  return yield* handled(request);
});

export const routed = (request: Request): Handled =>
  Option.getOrElse(otlp(request), () => keyed(request));
