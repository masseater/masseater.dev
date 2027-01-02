import { Console, Duration, Effect, Option, Schedule } from "effect";
import { HttpClient, HttpClientRequest } from "effect/http";
import { ChildProcess } from "effect/process";

import { ENDPOINT, HOST, PORT } from "./config/index.ts";

/** @hime5 lap.collector.ready-every-millis */
const READY_EVERY_MILLIS = 200;

/** @hime5 lap.collector.ready-every */
const READY_EVERY = Duration.millis(READY_EVERY_MILLIS);

/** @hime5 lap.collector.ready-attempts */
const READY_ATTEMPTS = 25;

/** @hime5 lap.collector.stop-after-seconds */
const STOP_AFTER_SECONDS = 10;

const ready = Effect.fn(function* ready() {
  const http = yield* HttpClient.HttpClient;
  yield* http.execute(HttpClientRequest.post(`${ENDPOINT}/v1/traces`)).pipe(
    Effect.retry({
      schedule: Schedule.spaced(READY_EVERY),
      times: READY_ATTEMPTS,
    }),
    Effect.scoped,
  );
});

/** @hime5 lap.collector.receiver-address */
const receiverAddress = `receivers::otlp::protocols::http::endpoint=${HOST}:${String(PORT)}`;

/** @hime5 lap.collector.profiles-gate */
const PROFILES_GATE = "--feature-gates=service.profilesSupport";

const startCollector = Effect.fn(function* startCollector(
  input: Readonly<{ directory: string; config: string }>,
) {
  const handle = yield* ChildProcess.make(
    "otelcol",
    ["--config", input.config, "--set", receiverAddress, PROFILES_GATE],
    {
      env: { OTEL_FILES: input.directory },
      extendEnv: true,
      stdout: "ignore",
      stderr: "ignore",
      killSignal: "SIGINT",
      forceKillAfter: Duration.seconds(STOP_AFTER_SECONDS),
    },
  );
  yield* ready();
  return handle;
});

type Collector = Effect.Success<ReturnType<typeof startCollector>>;

const stopCollector = Effect.fn(function* stopCollector(collector: Collector) {
  yield* collector.kill({ killSignal: "SIGINT" });
  yield* collector.exitCode;
});

const stopIfStarted = (collector: Option.Option<Collector>): Effect.Effect<void> =>
  Option.match(collector, {
    onNone: () => Effect.void,
    onSome: (started) =>
      stopCollector(started).pipe(
        Effect.tapError((failure) =>
          Console.error(`lap: the OpenTelemetry Collector did not stop: ${String(failure)}`),
        ),
        Effect.ignore,
      ),
  });

/** @internal */
export const withCollector = Effect.fn(function* withCollector<Value, Failure, Services>(
  input: Readonly<{ directory: string; config: string }>,
  run: Effect.Effect<Value, Failure, Services>,
) {
  const collector = yield* startCollector(input).pipe(
    Effect.tapError((failure) =>
      Console.error(
        `lap: no OpenTelemetry Collector, so only the time of the command is kept: ${String(failure)}`,
      ),
    ),
    Effect.option,
  );
  return yield* run.pipe(Effect.ensuring(stopIfStarted(collector)));
}, Effect.scoped);
