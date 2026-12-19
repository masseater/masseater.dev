import {
  CronEventSourceLive,
  R2,
  RateLimitBinding,
  Telemetry,
  Worker,
  cron,
} from "@alchemy.run/cloudflare";
import { JAPAN_GENERATION, JAPAN_OBJECT } from "@masseater.dev/cloudflare-account/japan";
import { Effect, Layer, Logger } from "effect";
import { HttpServerRequest, toWeb } from "effect/http/HttpServerRequest";
import { fromWeb } from "effect/http/HttpServerResponse";

import { PREFIX } from "#/app-name.ts";
import { BASE_PATH, CRON, ZONE } from "#/config/index.ts";
import { Audio, LIMITER } from "#/resources.ts";

import { Player } from "./player.worker.ts";
import { Stage, respond, schedule } from "./routes.ts";

export { Player } from "./player.worker.ts";

/** @hime5 three-twelve.three-twelve-worker.web-request */
const webRequest = HttpServerRequest.pipe(Effect.flatMap((request) => toWeb(request)));

/** @hime5 three-twelve.three-twelve-worker.bindings */
const bindings = Layer.mergeAll(
  Telemetry(),
  R2.ReadWriteBucketBinding,
  RateLimitBinding,
  CronEventSourceLive,
  Logger.layer([Logger.withLeveledConsole(Logger.formatStructured)]),
);

export default class ThreeTwelve extends Worker<ThreeTwelve>()(
  "ThreeTwelve",
  {
    main: import.meta.url,
    limits: { cpuMs: 200 },
    name: `${PREFIX}worker`,
    logpush: true,
    workersDev: false,
    routes: [{ pattern: `${ZONE}${BASE_PATH}/*`, zoneName: ZONE }],
  },
  Effect.gen(function* threeTwelve() {
    const players = yield* Player;
    const audio = yield* R2.ReadWriteBucket(Audio);
    const limiter = yield* LIMITER;
    const stage = Effect.all({ audio: audio.raw, limiter: limiter.raw }, { concurrency: 1 }).pipe(
      Effect.map((bound) => ({
        ...bound,
        player: players.getByName(`player${JAPAN_GENERATION}`, JAPAN_OBJECT),
      })),
    );
    yield* cron(CRON, () => schedule().pipe(Effect.provideServiceEffect(Stage, stage)));
    return {
      fetch: Effect.all([webRequest, stage], { concurrency: 1 }).pipe(
        Effect.flatMap(([request, bound]) =>
          respond(request).pipe(Effect.provideService(Stage, bound)),
        ),
        Effect.map((response) => fromWeb(response)),
        Effect.orDie,
      ),
    };
  }).pipe(Effect.provide(bindings)),
) {}
