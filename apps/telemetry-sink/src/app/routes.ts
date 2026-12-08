import { groupsOf } from "@r_masseater/node-repo/text";
import { Effect, Option, pipe } from "effect";

import { admits } from "#/features/admit-key/index.ts";
import { putBatch } from "#/features/keep-batches/index.ts";
import { putOtlp } from "#/features/keep-otlp/index.ts";
import { KeyDigest } from "#/shared/config/index.ts";
import { BatchStore } from "#/shared/lib/batch-store.ts";
import { STATUS, status } from "#/shared/lib/responses.ts";

/** @hime5 telemetry-sink.routes.put-route */
const PUT_ROUTE = /^\/v1\/batches\/(?<session>[A-Za-z0-9_-]{1,100})\/(?<sequence>[0-9]{1,15})$/u;

/** @hime5 telemetry-sink.routes.otlp-route */
const OTLP_ROUTE = /^\/v1\/(?<signal>traces|logs|metrics)$/u;

/** @hime5 telemetry-sink.routes.unknown-caller */
const UNKNOWN_CALLER = "unknown";

/** @hime5 telemetry-sink.routes.no-prefix */
const NO_PREFIX = "";

export type Handled = Effect.Effect<Response, never, BatchStore>;

const answer = (code: number): Handled => Effect.succeed(status(code));

/** @hime5 telemetry-sink.routes.otlp-caller */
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
    groupsOf(OTLP_ROUTE)(new URL(request.url).pathname),
    Option.filter(() => request.method === "POST"),
    Option.map((groups) => exported(request, groups["signal"] ?? NO_PREFIX)),
  );

const handled = (request: Request): Handled => {
  const url = new URL(request.url);
  return groupsOf(PUT_ROUTE)(url.pathname).pipe(
    Option.filter(() => request.method === "PUT"),
    Option.match({
      onNone: () => answer(STATUS.notFound),
      onSome: (groups) =>
        putBatch(request, groups["session"] ?? NO_PREFIX, groups["sequence"] ?? NO_PREFIX),
    }),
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
