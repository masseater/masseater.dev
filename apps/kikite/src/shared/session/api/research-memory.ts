import { Array as Arr, Effect, Option, Schema, pipe } from "effect";

import { ResearchAsk, ResearchRequest, SessionRecord } from "#/shared/api/index.ts";
import type { InterviewSummary } from "#/shared/api/index.ts";
import type { StoreFailed } from "#/shared/session/model/store-failed.ts";

import { recentRecords } from "./session-store.ts";
import type { SessionsDb } from "./session-store.ts";

const decodeAsk = Schema.decodeUnknownEffect(Schema.fromJsonString(ResearchAsk));
const decodeRecord = Schema.decodeUnknownEffect(Schema.fromJsonString(SessionRecord));
const encodeRequest = Schema.encodeEffect(Schema.fromJsonString(ResearchRequest));

const memoryLine = ({ theme, points }: InterviewSummary): string =>
  pipe(points, Arr.join("、"), (said) => `${theme}: ${said}`);

const summaryIn = (record: string): Effect.Effect<Option.Option<InterviewSummary>> =>
  decodeRecord(record).pipe(
    Effect.map(({ summary }) => summary),
    Effect.orElseSucceed(Option.none<InterviewSummary>),
  );

/** @hime5 kikite.research-memory.memory */
const memory = recentRecords.pipe(
  Effect.flatMap((items) => Effect.forEach(items, summaryIn, { concurrency: 1 })),
  Effect.map(Arr.getSomes),
  Effect.map(Arr.filter(({ theme }) => theme !== "")),
  Effect.map(Arr.map(memoryLine)),
);

const withMemory = Effect.fn("kikite.researchMemory")(function* withMemory(request: Request) {
  const text = yield* Effect.promise(() => request.text());
  const ask = yield* decodeAsk(text);
  const remembered = yield* memory;
  const body = yield* encodeRequest({ ...ask, memory: remembered });
  return new Request(request.url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
  });
}) satisfies (
  request: Request,
) => Effect.Effect<Request, Schema.SchemaError | StoreFailed, SessionsDb>;

/** @hime5 kikite.research-memory.bad-request */
const BAD_REQUEST = 400;

/** @hime5 kikite.research-memory.server-error */
const SERVER_ERROR = 500;

const rejected = (code: number) => (): Effect.Effect<Response> =>
  Effect.succeed(new Response("", { status: code }));

export const researched =
  (forward: (next: Request) => Promise<Response>) =>
  (request: Request): Effect.Effect<Response, never, SessionsDb> =>
    withMemory(request).pipe(
      Effect.flatMap((next) => Effect.promise(() => forward(next))),
      Effect.catchTags({ SchemaError: rejected(BAD_REQUEST), StoreFailed: rejected(SERVER_ERROR) }),
    );
