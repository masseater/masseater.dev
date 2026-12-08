import { runner } from "@r_masseater/workers-otel/workers-tracing/effect";
import { DurableObject } from "cloudflare:workers";
import type { env as workerEnv } from "cloudflare:workers";
import { Duration, Effect, Logger, Option, Schedule } from "effect";

import {
  API_PORT,
  INTERVIEWER_IDLE,
  INTERVIEWER_IMAGE,
  INTERVIEWER_INSTANCE,
  INTERVIEWER_STARTUP,
} from "#/shared/config/index.ts";
import { withoutCredentials } from "#/shared/lib/caller-credentials.ts";

import { frontDoor } from "./front-door.ts";
import { down } from "./interviewer-down.ts";
import type { InterviewerDown } from "./interviewer-down.ts";

/** @hime5 kikite.kikite.logger */
const logger = Logger.layer([Logger.withLeveledConsole(Logger.formatStructured)]);
const runLogged = runner(logger);

/** @hime5 kikite.kikite.service-unavailable */
const SERVICE_UNAVAILABLE = 503;

/** @hime5 kikite.kikite.container-origin */
const CONTAINER_ORIGIN = "http://interviewer";

/** @hime5 kikite.kikite.startup-retry */
const STARTUP_RETRY = {
  schedule: Schedule.spaced(INTERVIEWER_STARTUP.spacing),
  times: INTERVIEWER_STARTUP.probes,
} as const;

const start = Effect.fn("kikite.startInterviewer")(function* start(
  container: Container,
  secret: SecretsStoreSecret,
) {
  if (container.running) {
    return;
  }
  const image = yield* Effect.fromOption(
    Option.fromUndefinedOr(container.images[INTERVIEWER_IMAGE]),
    () => down(`image ${INTERVIEWER_IMAGE} is not bound`),
  );
  const token = yield* Effect.tryPromise({
    try: () => secret.get(),
    catch: down,
  });
  yield* Effect.try({
    try: () => {
      container.start({
        image,
        enableInternet: true,
        instance: INTERVIEWER_INSTANCE,
        env: { CLAUDE_CODE_OAUTH_TOKEN: token },
      });
    },
    catch: down,
  });
  yield* Effect.tryPromise({
    try: () => container.setInactivityTimeout(Duration.toMillis(INTERVIEWER_IDLE)),
    catch: down,
  });
});

const containerUrl = (url: string): string => {
  const { pathname, search } = new URL(url);
  return `${CONTAINER_ORIGIN}${pathname}${search}`;
};

const containerOf = (ctx: DurableObjectState): Effect.Effect<Container, InterviewerDown> =>
  Effect.fromOption(Option.fromUndefinedOr(ctx.container), () =>
    down("the durable object has no container"),
  );

const forward = Effect.fn("kikite.forward")(function* forward(
  container: Container,
  secret: SecretsStoreSecret,
  request: Request,
) {
  yield* start(container, secret);
  const body = yield* Effect.tryPromise({ try: () => request.arrayBuffer(), catch: down });
  return yield* Effect.tryPromise({
    try: () =>
      container.getTcpPort(API_PORT).fetch(containerUrl(request.url), {
        method: request.method,
        headers: withoutCredentials(request),
        body,
      }),
    catch: down,
  }).pipe(Effect.retry(STARTUP_RETRY));
});

export class Interviewer extends DurableObject {
  public override fetch(request: Request): Promise<Response> {
    return runLogged(
      containerOf(this.ctx).pipe(
        Effect.flatMap((container) =>
          forward(container, this.env.CLAUDE_CODE_OAUTH_TOKEN, request),
        ),
        Effect.catchTag("InterviewerDown", ({ message }) =>
          Effect.logError("kikite.interviewerDown").pipe(
            Effect.annotateLogs({ message }),
            Effect.as(new Response(message, { status: SERVICE_UNAVAILABLE })),
          ),
        ),
      ),
    );
  }
}

/** @hime5 kikite.kikite.worker */
const worker: ExportedHandler<typeof workerEnv> = {
  fetch: (request, env) => frontDoor(env)(request),
};

export default worker;
