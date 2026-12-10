import { Effect, Option, pipe } from "effect";

import { admits } from "#/admit-key/index.ts";
import { BatchStore } from "#/batch-store.ts";
import { KeyDigest } from "#/config/index.ts";
import { putBatch } from "#/keep-batches/index.ts";
import { putOtlp } from "#/keep-otlp/index.ts";
import { STATUS, status } from "#/responses.ts";

/** @hime5 telemetry-sink.routes.put-route */
const PUT_ROUTE = new URLPattern({ pathname: "/v1/batches/:session/:sequence" });

/** @hime5 telemetry-sink.routes.otlp-route */
const OTLP_ROUTE = new URLPattern({ pathname: "/v1/:signal" });

/** @hime5 telemetry-sink.routes.session-pattern */
const SESSION_PATTERN = /^[A-Za-z0-9_-]{1,100}$/u;

/** @hime5 telemetry-sink.routes.sequence-pattern */
const SEQUENCE_PATTERN = /^[0-9]{1,15}$/u;

/** @hime5 telemetry-sink.routes.otlp-signals */
const OTLP_SIGNALS = new Set(["traces", "logs", "metrics"]);

/** @hime5 telemetry-sink.routes.unknown-caller */
const UNKNOWN_CALLER = "unknown";

/** @hime5 telemetry-sink.routes.handled */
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
    Option.fromNullishOr(OTLP_ROUTE.exec({ pathname: new URL(request.url).pathname })),
    Option.filter(() => request.method === "POST"),
    Option.flatMap(({ pathname: { groups } }) => Option.fromNullishOr(groups["signal"])),
    Option.filter((signal) => OTLP_SIGNALS.has(signal)),
    Option.map((signal) => exported(request, signal)),
  );

const handled = (request: Request): Handled => {
  const url = new URL(request.url);
  return pipe(
    Option.fromNullishOr(PUT_ROUTE.exec({ pathname: url.pathname })),
    Option.filter(() => request.method === "PUT"),
    Option.flatMap(({ pathname: { groups } }) =>
      Option.all({
        session: pipe(
          Option.fromNullishOr(groups["session"]),
          Option.filter((value) => SESSION_PATTERN.test(value)),
        ),
        sequence: pipe(
          Option.fromNullishOr(groups["sequence"]),
          Option.filter((value) => SEQUENCE_PATTERN.test(value)),
        ),
      }),
    ),
    Option.match({
      onNone: () => answer(STATUS.notFound),
      onSome: ({ session, sequence }) => putBatch(request, session, sequence),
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
