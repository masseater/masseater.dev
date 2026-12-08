import { expect, layer } from "@effect/vitest";
import { Array as Arr, Effect, Layer, MutableRef } from "effect";
import { HttpClient, HttpClientResponse } from "effect/http";
import type { HttpClientRequest } from "effect/http";
import { AtomRegistry } from "effect/reactivity";
import { TestClock } from "effect/testing";

import { ApiOrigin } from "#/shared/api/index.ts";
import { entriesAtom, recordingAtom } from "#/shared/interview/model/atoms.ts";
import type { Entry } from "#/shared/interview/model/atoms.ts";
import { modify, write } from "#/shared/lib/registry.ts";

import { autosaving } from "./upload.ts";

/** @hime5 kikite.upload.test.id */
const ID = "0b6f7c1e-2f3a-4d5b-8c9d-0e1f2a3b4c5d";

/** @hime5 kikite.upload.test.origin */
const ORIGIN = "https://kikite.test";

/** @hime5 kikite.upload.test.interval */
const INTERVAL = "3 seconds";

/** @hime5 kikite.upload.test.started */
const STARTED = 1000;

/** @hime5 kikite.upload.test.first */
const FIRST = 0;

/** @hime5 kikite.upload.test.second */
const SECOND = 1;

/** @hime5 kikite.upload.test.two-uploads */
const TWO_UPLOADS = 2;

/** @hime5 kikite.upload.test.upload */
const UPLOAD = `PUT ${ORIGIN}/api/sessions/${ID}`;

/** @hime5 kikite.upload.test.sent */
const sent = MutableRef.make<readonly string[]>([]);

const speech = (id: number, text: string): Entry => ({
  kind: "speech",
  id,
  at: STARTED,
  text,
  by: "voice",
});

const answered = (
  request: HttpClientRequest.HttpClientRequest,
): HttpClientResponse.HttpClientResponse => {
  MutableRef.update(sent, Arr.append(`${request.method} ${request.url}`));
  return HttpClientResponse.fromWeb(request, Response.json({ id: ID }));
};

/** @hime5 kikite.upload.test.fake-server */
const fakeServer = HttpClient.make((request) => Effect.sync(() => answered(request)));

/** @hime5 kikite.upload.test.first-speech */
const FIRST_SPEECH = speech(FIRST, "最初");

/** @hime5 kikite.upload.test.second-speech */
const SECOND_SPEECH = speech(SECOND, "次");

/** @hime5 kikite.upload.test.wait-interval */
const waitInterval = Effect.yieldNow.pipe(Effect.andThen(TestClock.adjust(INTERVAL)));

const uploadsAfter = (
  change: Effect.Effect<void, never, AtomRegistry.AtomRegistry>,
): Effect.Effect<readonly string[], never, AtomRegistry.AtomRegistry> =>
  change.pipe(
    Effect.andThen(waitInterval),
    Effect.andThen(waitInterval),
    Effect.andThen(Effect.sync(() => MutableRef.get(sent))),
  );

layer(
  Layer.mergeAll(
    AtomRegistry.layer,
    Layer.succeed(HttpClient.HttpClient, fakeServer),
    Layer.succeed(ApiOrigin, ORIGIN),
  ),
)("autosaving", (it) => {
  it.effect("uploads a session once per change and never an empty one", () =>
    Effect.gen(function* test() {
      yield* write(recordingAtom, { id: ID, startedAt: STARTED });
      yield* Effect.forkScoped(autosaving);
      const beforeSpeech = yield* uploadsAfter(Effect.void);

      expect(beforeSpeech).toStrictEqual([]);

      const afterSpeech = yield* write(entriesAtom, [FIRST_SPEECH]).pipe(uploadsAfter);

      expect(afterSpeech).toStrictEqual([UPLOAD]);

      const afterMore = yield* modify(entriesAtom, Arr.append(SECOND_SPEECH)).pipe(uploadsAfter);

      expect(afterMore).toHaveLength(TWO_UPLOADS);
    }).pipe(Effect.scoped),
  );
});
