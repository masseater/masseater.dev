import { expect, layer } from "@effect/vitest";
import { Array as Arr, Effect, Layer, MutableRef, Option, String as Str, pipe } from "effect";
import { HttpClient, HttpClientResponse } from "effect/http";
import type { HttpClientRequest } from "effect/http";
import { AtomRegistry } from "effect/reactivity";

import { ApiOrigin } from "#/shared/api/index.ts";
import { leadsAtom, summaryAtom } from "#/shared/interview/index.ts";
import { read, write } from "#/shared/lib/registry.ts";

import { research } from "./research.ts";

/** @hime5 kikite.research.test.origin */
const ORIGIN = "https://kikite.test";

/** @hime5 kikite.research.test.once */
const ONCE = 1;

/** @hime5 kikite.research.test.lead */
const LEAD = { topic: "VR 酔い対策", detail: "視野を狭める", source: "https://example.com" };

/** @hime5 kikite.research.test.sent */
const sent = MutableRef.make<readonly string[]>([]);

const answered = (
  request: HttpClientRequest.HttpClientRequest,
): HttpClientResponse.HttpClientResponse => {
  MutableRef.update(sent, Arr.append(request.url));
  return HttpClientResponse.fromWeb(request, Response.json({ leads: [LEAD] }));
};

/** @hime5 kikite.research.test.fake-server */
const fakeServer = HttpClient.make((request) => Effect.sync(() => answered(request)));

/** @hime5 kikite.research.test.summary */
const SUMMARY = { theme: "3D 酔い", points: ["エルデンリングで酔う"], open: [], next: [] };

layer(
  Layer.mergeAll(
    AtomRegistry.layer,
    Layer.succeed(HttpClient.HttpClient, fakeServer),
    Layer.succeed(ApiOrigin, ORIGIN),
  ),
)("research", (it) => {
  it.effect("researches a summary once and keeps the leads it found", () =>
    Effect.gen(function* test() {
      MutableRef.set(sent, []);
      yield* write(summaryAtom, { status: "ready", summary: Option.some(SUMMARY) });
      yield* research();
      yield* research();
      const leads = yield* read(leadsAtom);

      expect(leads).toStrictEqual([LEAD]);

      const researched = pipe(MutableRef.get(sent), Arr.filter(Str.endsWith("/api/research")));

      expect(researched).toHaveLength(ONCE);
    }),
  );
});
