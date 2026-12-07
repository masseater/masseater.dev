import { expect, it } from "@effect/vitest";
import { Effect } from "effect";

import worker from "./intake.ts";

const OK = 200;
const NOT_FOUND = 404;

const forwardedTo = (path: string): Effect.Effect<Readonly<{ status: number; seen: string[] }>> => {
  const seen: string[] = [];
  const WATASHI = {
    fetch: (request: Request): Promise<Response> => {
      seen.push(request.url);
      return Promise.resolve(new Response("ok"));
    },
  };
  const request = new Request(`https://watashi-intake.masseater.dev${path}?kind=x`, {
    method: "PUT",
  });
  return Effect.promise(() => worker.fetch(request, { WATASHI })).pipe(
    Effect.map((response) => ({ status: response.status, seen })),
  );
};

it.effect("forwards the intake paths to watashi", () =>
  Effect.gen(function* forwards() {
    const { status, seen } = yield* forwardedTo("/api/conversations");

    expect(status).toBe(OK);
    expect(seen).toStrictEqual(["https://watashi.masseater.dev/api/conversations?kind=x"]);
  }),
);

it.effect("answers 404 for every other path", () =>
  Effect.gen(function* refuses() {
    const { status, seen } = yield* forwardedTo("/api/tokens");

    expect(status).toBe(NOT_FOUND);
    expect(seen).toStrictEqual([]);
  }),
);
