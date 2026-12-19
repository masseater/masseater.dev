import { D1, Telemetry, Worker } from "@alchemy.run/cloudflare";
import type { DurableObjectStub } from "@alchemy.run/cloudflare";
import { JAPAN_PLACEMENT } from "@masseater.dev/cloudflare-account/japan";
import { Build } from "alchemy/Command";
import { Effect, Layer, Logger } from "effect";
import { HttpServerRequest, fromWeb as requestOf, toWeb } from "effect/http/HttpServerRequest";
import { fromWeb, toWeb as responseOf } from "effect/http/HttpServerResponse";

import { HOST } from "#/config/index.ts";
import { Sessions } from "#/resources.ts";

import { frontDoor } from "./front-door.ts";
import type { Interviewer as InterviewerStub } from "./front-door.ts";
import { Interviewer } from "./interviewer.worker.ts";

export { Interviewer } from "./interviewer.worker.ts";

/** @hime5 kikite.kikite-worker.web-request */
const webRequest = HttpServerRequest.pipe(Effect.flatMap((request) => toWeb(request)));

/** @hime5 kikite.kikite-worker.bindings */
const bindings = Layer.mergeAll(
  Telemetry(),
  D1.QueryDatabaseBinding,
  Logger.layer([Logger.withLeveledConsole(Logger.formatStructured)]),
);

/** @hime5 kikite.kikite-worker.props */
const props = Build("ClientBuild", {
  command: "vp build",
  outdir: "dist/client",
  memo: false,
}).pipe(
  Effect.map(({ outdir }) => ({
    main: import.meta.url,
    limits: { cpuMs: 200 },
    logpush: true,
    placement: JAPAN_PLACEMENT,
    domain: HOST,
    workersDev: false,
    assets: {
      directory: outdir,
      notFoundHandling: "single-page-application" as const,
      runWorkerFirst: ["/api/*"],
    },
  })),
);

const interviewerOf = (stub: DurableObjectStub<unknown>): InterviewerStub => ({
  fetch: (request) =>
    stub.fetch(requestOf(request)).pipe(
      Effect.map((response) => responseOf(response)),
      Effect.orDie,
    ),
});

export default class Kikite extends Worker<Kikite>()(
  "Kikite",
  props,
  Effect.gen(function* kikite() {
    const interviewers = yield* Interviewer;
    const sessions = yield* D1.QueryDatabase(Sessions);
    const door = sessions.raw.pipe(
      Effect.map((SESSIONS) =>
        frontDoor({
          SESSIONS,
          INTERVIEWER: {
            getByName: (name, options) => interviewerOf(interviewers.getByName(name, options)),
          },
        }),
      ),
    );
    return {
      fetch: Effect.all([webRequest, door], { concurrency: 1 }).pipe(
        Effect.flatMap(([request, answer]) => answer(request)),
        Effect.map((response) => fromWeb(response)),
        Effect.orDie,
      ),
    };
  }).pipe(Effect.provide(bindings)),
) {}
