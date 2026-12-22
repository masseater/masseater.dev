import { Effect, Option } from "effect";
import type { HttpClient } from "effect/http";
import type { ChildProcessSpawner } from "effect/process";
import type { Browser } from "playwright";

import { findingOf } from "#/finding/index.ts";
import type { Finding } from "#/finding/index.ts";
import { browseOrigin } from "#/unleash-gremlins/browse-origin.ts";
import { serveDevServer } from "#/unleash-gremlins/serve-dev-server.ts";
import type { Target } from "#/unleash-gremlins/targets.ts";

const failed = (target: Target, message: string): readonly Finding[] => [
  findingOf({ kind: `${target.surface}-load`, target: target.origin, detail: message }),
];

const unleashed = Effect.fn(function* unleashed(
  input: Readonly<{ browser: Browser; target: Target }>,
) {
  yield* Option.match(input.target.serve, {
    onNone: () => Effect.void,
    onSome: serveDevServer,
  });
  return yield* browseOrigin(input);
});

const safely = (
  input: Readonly<{ browser: Browser; target: Target }>,
): Effect.Effect<
  readonly Finding[],
  never,
  ChildProcessSpawner.ChildProcessSpawner | HttpClient.HttpClient
> =>
  Effect.scoped(unleashed(input)).pipe(
    Effect.match({
      onFailure: ({ message }) => failed(input.target, message),
      onSuccess: (found): readonly Finding[] => found,
    }),
  );

/** @internal */
export const unleashOrigin = safely;
