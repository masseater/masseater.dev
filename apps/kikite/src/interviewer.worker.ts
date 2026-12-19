import { DurableObject, DurableObjectState, SecretsStore } from "@alchemy.run/cloudflare";
import { Duration, Effect, Option, Schedule } from "effect";
import { HttpServerRequest, toWeb } from "effect/http/HttpServerRequest";
import { fromWeb } from "effect/http/HttpServerResponse";

import { withoutCredentials } from "#/caller-credentials.ts";
import {
  API_PORT,
  INTERVIEWER_IDLE,
  INTERVIEWER_IMAGE,
  INTERVIEWER_INSTANCE,
  INTERVIEWER_STARTUP,
} from "#/config/index.ts";
import { ClaudeToken, InterviewerImage } from "#/resources.ts";

import { down } from "./interviewer-down.ts";
import type { InterviewerDown } from "./interviewer-down.ts";

/** @hime5 kikite.interviewer-worker.service-unavailable */
const SERVICE_UNAVAILABLE = 503;

/** @hime5 kikite.interviewer-worker.container-origin */
const CONTAINER_ORIGIN = "http://interviewer";

/** @hime5 kikite.interviewer-worker.startup-retry */
const STARTUP_RETRY = {
  schedule: Schedule.spaced(INTERVIEWER_STARTUP.spacing),
  times: INTERVIEWER_STARTUP.probes,
} as const;

/** @hime5 kikite.interviewer-worker.web-request */
const webRequest = HttpServerRequest.pipe(
  Effect.flatMap((request) => toWeb(request)),
  Effect.mapError(down),
);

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

const containerOf = (container: Container | undefined): Effect.Effect<Container, InterviewerDown> =>
  Effect.fromOption(Option.fromUndefinedOr(container), () =>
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

export class Interviewer extends DurableObject<Interviewer>()(
  "Interviewer",
  Effect.all([InterviewerImage, ClaudeToken], { concurrency: 1 }).pipe(
    Effect.flatMap(([, token]) => SecretsStore.ReadSecret(token)),
    Effect.map((secret) =>
      Effect.gen(function* interviewerInstance() {
        const { raw } = yield* DurableObjectState;
        const answer = Effect.all([containerOf(raw.container), secret.raw, webRequest], {
          concurrency: 1,
        }).pipe(
          Effect.flatMap(([container, bound, request]) => forward(container, bound, request)),
          Effect.catchTag("InterviewerDown", ({ message }) =>
            Effect.logError("kikite.interviewerDown").pipe(
              Effect.annotateLogs({ message }),
              Effect.as(new Response(message, { status: SERVICE_UNAVAILABLE })),
            ),
          ),
        );
        return { fetch: answer.pipe(Effect.map((response) => fromWeb(response))) };
      }),
    ),
    Effect.provide(SecretsStore.ReadSecretBinding),
  ),
) {}
