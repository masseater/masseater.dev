import {
  Array as Arr,
  Effect,
  Logger,
  ManagedRuntime,
  Option,
  Predicate,
  Record as Rec,
  Schema,
  Stream,
  pipe,
} from "effect";

const MAX_BYTES = 65_536;
const MAX_ITEMS = 256;
const ACCEPTED = 202;
const REJECTED = 400;
const TOO_LARGE = 413;
const NOT_ALLOWED = 405;
const FORBIDDEN = 403;
const PREFLIGHT_OK = 200;
const PREFLIGHT_MAX_AGE = "86400";

export interface BrowserSignal<Payload> {
  readonly name: string;
  readonly payload: Schema.Codec<Payload, unknown>;
  readonly of: (service: string) => (payload: Payload) => Payload;
  readonly count: (payload: Payload) => number;
  readonly record: (payload: Payload) => Effect.Effect<void>;
}

export interface BrowserOptions {
  readonly service: string;
  readonly crossOrigin?: Readonly<Record<string, string>>;
}

const taggedError = Schema.TaggedError;

class Rejected extends taggedError<Rejected, { readonly brand: unique symbol }>()("Rejected", {
  status: Schema.Int,
  reason: Schema.String,
}) {}

const reject = (status: number, reason: string): Rejected => Rejected.make({ status, reason });

const declaredLength = (request: Request): number =>
  Number(request.headers.get("content-length") ?? "0");

const hostOf = (url: string): Option.Option<string> =>
  pipe(
    Option.liftPredicate(url, (candidate) => URL.canParse(candidate)),
    Option.map((parsed) => new URL(parsed).host),
  );

const isSameOrigin = (request: Request): boolean =>
  pipe(
    Option.fromNullishOr(request.headers.get("origin")),
    Option.flatMap(hostOf),
    Option.exists((host) => host === new URL(request.url).host),
  );

const originOf = (request: Request): Option.Option<string> =>
  pipe(
    Option.fromNullishOr(request.headers.get("origin")),
    Option.filter((origin) => URL.canParse(origin)),
    Option.map((origin) => new URL(origin).origin),
  );

const crossOriginService = (
  crossOrigin: Readonly<Record<string, string>>,
  request: Request,
): Option.Option<string> =>
  pipe(
    originOf(request),
    Option.flatMap((origin) => Rec.get(crossOrigin, origin)),
  );

const serviceFor = (
  { service, crossOrigin = {} }: BrowserOptions,
  request: Request,
): Option.Option<string> =>
  Option.orElse(
    Option.liftPredicate(service, () => isSameOrigin(request)),
    () => crossOriginService(crossOrigin, request),
  );

interface Read {
  readonly bytes: number;
  readonly chunks: readonly Uint8Array[];
}

const NOTHING_READ: Read = { bytes: 0, chunks: [] };

const isOver = ({ bytes }: Read): boolean => bytes > MAX_BYTES;

const textOf = (chunks: readonly Uint8Array[]): string => {
  const decoder = new TextDecoder();
  return pipe(
    chunks,
    Arr.map((chunk) => decoder.decode(chunk, { stream: true })),
    Arr.join(""),
  );
};

const bodyWithin = (evaluate: () => ReadableStream<unknown>): Effect.Effect<string, Rejected> =>
  Stream.fromReadableStream({
    evaluate,
    onError: () => reject(REJECTED, "unreadable body"),
  }).pipe(
    Stream.filter(Predicate.isUint8Array),
    Stream.scan(
      () => NOTHING_READ,
      ({ bytes, chunks }, chunk): Read => ({
        bytes: bytes + chunk.byteLength,
        chunks: [...chunks, chunk],
      }),
    ),
    Stream.takeUntil(isOver),
    Stream.runLast,
    Effect.map(Option.getOrElse(() => NOTHING_READ)),
    Effect.filterOrFail(
      (read) => !isOver(read),
      () => reject(TOO_LARGE, "body too large"),
    ),
    Effect.map(({ chunks }) => textOf(chunks)),
  );

const textWithin = (request: Request): Effect.Effect<string, Rejected> =>
  Effect.gen(function* readWithin() {
    if (declaredLength(request) > MAX_BYTES) {
      return yield* reject(TOO_LARGE, "declared body too large");
    }
    return yield* Option.match(Option.fromNullishOr(request.body), {
      onNone: () => Effect.succeed(""),
      onSome: (body) => bodyWithin(() => body),
    });
  });

const receive = <Payload>(
  signal: BrowserSignal<Payload>,
  options: BrowserOptions,
  request: Request,
): Effect.Effect<Payload, Rejected> =>
  Effect.gen(function* receiveFromBrowser() {
    if (request.method !== "POST") {
      return yield* reject(NOT_ALLOWED, "method not allowed");
    }
    const service = yield* Effect.fromOption(serviceFor(options, request)).pipe(
      Effect.mapError(() => reject(FORBIDDEN, "not an allowed origin")),
    );
    const text = yield* textWithin(request);
    const decoded = yield* Schema.decodeEffect(Schema.fromJsonString(signal.payload))(text).pipe(
      Effect.mapError(() => reject(REJECTED, `not an OTLP JSON ${signal.name} request`)),
    );
    const kept = signal.of(service)(decoded);
    if (signal.count(kept) > MAX_ITEMS) {
      return yield* reject(TOO_LARGE, `too many ${signal.name}`);
    }
    return kept;
  });

const runtime = ManagedRuntime.make(
  Logger.layer([Logger.withLeveledConsole(Logger.formatStructured)]),
);

const empty = (status: number): Response => new Response("", { status });

const rejected = ({
  status,
  reason,
}: Readonly<{ status: number; reason: string }>): Effect.Effect<Response> =>
  Effect.logWarning("otlp.browser_rejected").pipe(
    Effect.annotateLogs({ reason }),
    Effect.as(empty(status)),
  );

const respond = <Payload>(
  signal: BrowserSignal<Payload>,
  options: BrowserOptions,
  request: Request,
): Effect.Effect<Response> =>
  receive(signal, options, request).pipe(
    Effect.flatMap(signal.record),
    Effect.as(empty(ACCEPTED)),
    Effect.catchTag("Rejected", rejected),
  );

const allowedOrigin = (
  { crossOrigin = {} }: BrowserOptions,
  request: Request,
): Option.Option<string> =>
  pipe(
    originOf(request),
    Option.filter((origin) => Rec.has(crossOrigin, origin)),
  );

const corsHeaders = (origin: string): Readonly<Record<string, string>> => ({
  "access-control-allow-origin": origin,
  vary: "Origin",
});

const preflight = (origin: string): Response => {
  const response = empty(PREFLIGHT_OK);
  for (const [name, value] of Rec.toEntries({
    ...corsHeaders(origin),
    "access-control-allow-methods": "POST",
    "access-control-allow-headers": "content-type",
    "access-control-max-age": PREFLIGHT_MAX_AGE,
  })) {
    response.headers.set(name, value);
  }
  return response;
};

const withCors = (response: Response, origin: string): Response => {
  for (const [name, value] of Rec.toEntries(corsHeaders(origin))) {
    response.headers.set(name, value);
  }
  return response;
};

const isPreflight = (request: Request): boolean => request.method === "OPTIONS";

const answer = <Payload>(
  signal: BrowserSignal<Payload>,
  options: BrowserOptions,
  request: Request,
): Effect.Effect<Response> =>
  Option.match(allowedOrigin(options, request), {
    onNone: () => respond(signal, options, request),
    onSome: (origin) =>
      Option.match(Option.liftPredicate(request, isPreflight), {
        onNone: () =>
          respond(signal, options, request).pipe(
            Effect.map((response) => withCors(response, origin)),
          ),
        onSome: () => Effect.succeed(preflight(origin)),
      }),
  });

export const receiver =
  <Payload>(signal: BrowserSignal<Payload>) =>
  (options: BrowserOptions) =>
  (request: Request): Promise<Response> =>
    runtime.runPromise(answer(signal, options, request));
