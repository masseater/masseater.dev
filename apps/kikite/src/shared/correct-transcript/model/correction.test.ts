import { expect, layer } from "@effect/vitest";
import { Effect, Layer } from "effect";
import { HttpClient, HttpClientResponse } from "effect/http";
import { AtomRegistry } from "effect/reactivity";

import { ApiOrigin } from "#/shared/api/index.ts";
import type { Input } from "#/shared/interview/index.test.support.ts";
import { entriesAtom, heardAtom } from "#/shared/interview/index.ts";
import type { Entry } from "#/shared/interview/index.ts";
import { read, write } from "#/shared/lib/registry.ts";

import { correct } from "./correction.ts";

/** @hime5 kikite.correction.test.origin */
const ORIGIN = "https://kikite.test";

/** @hime5 kikite.correction.test.at */
const AT = 1000;

/** @hime5 kikite.correction.test.first */
const FIRST = 0;

/** @hime5 kikite.correction.test.second */
const SECOND = 1;

/** @hime5 kikite.correction.test.fake-server */
const fakeServer = HttpClient.make((request) =>
  Effect.sync(() =>
    HttpClientResponse.fromWeb(
      request,
      Response.json({ lines: [{ id: FIRST, text: "右に文字起こしが出る" }] }),
    ),
  ),
);

const speech = (id: number, text: string, by: Input): Entry => ({
  kind: "speech",
  id,
  at: AT,
  text,
  by,
});

layer(
  Layer.mergeAll(
    AtomRegistry.layer,
    Layer.succeed(HttpClient.HttpClient, fakeServer),
    Layer.succeed(ApiOrigin, ORIGIN),
  ),
)("correct", (it) => {
  it.effect("replaces misheard voice lines and keeps what was heard", () =>
    Effect.gen(function* test() {
      yield* write(entriesAtom, [
        speech(FIRST, "右にオゾンコシが出る", "voice"),
        speech(SECOND, "手で打った", "typed"),
      ]);
      yield* correct();
      const entries = yield* read(entriesAtom);

      expect(entries).toStrictEqual([
        { ...speech(FIRST, "右に文字起こしが出る", "voice"), raw: "右にオゾンコシが出る" },
        speech(SECOND, "手で打った", "typed"),
      ]);

      const heard = yield* read(heardAtom);

      expect(heard.correctedThrough).toBe(FIRST);
    }),
  );
});
