import { ENDPOINT_FILE } from "@r_masseater/node-repo/local-server";
import {
  Array as Arr,
  Clock,
  Context,
  Duration,
  Effect,
  FileSystem,
  Layer,
  Option,
  Path,
  pipe,
} from "effect";

import type { Suggestion } from "#/api/index.ts";
import { IDLE_LIMIT, SERVER_FLAG } from "#/config/index.ts";
import { runDetached } from "#/detach.ts";

import { KoganeClient, koganeClientLayer } from "./client.ts";
import { suggestionsText } from "./suggestions-text.ts";

/** @internal */
export type Request = Readonly<{ directory: string; prompt: string }>;

/** @hime5 kogane.ask.starting-file */
const STARTING_FILE = "starting";
/** @hime5 kogane.ask.start-grace-minutes */
const START_GRACE_MINUTES = 1;
/** @hime5 kogane.ask.answer-seconds */
const ANSWER_SECONDS = 3;
/** @hime5 kogane.ask.start-grace */
const START_GRACE = Duration.minutes(START_GRACE_MINUTES);
/** @hime5 kogane.ask.answer-limit */
const ANSWER_LIMIT = Duration.seconds(ANSWER_SECONDS);
/** @hime5 kogane.ask.no-suggestions */
const NO_SUGGESTIONS: readonly Suggestion[] = [];

const youngerThan = Effect.fn("youngerThan")(function* youngerThan(
  file: string,
  limit: Duration.Duration,
) {
  const fs = yield* FileSystem.FileSystem;
  const now = yield* Clock.currentTimeMillis;
  const info = yield* Effect.option(fs.stat(file));
  return pipe(
    info,
    Option.flatMap(({ mtime }) => mtime),
    Option.exists((time) => now - time.getTime() < Duration.toMillis(limit)),
  );
});

const startServer = Effect.fn("startServer")(function* startServer(dataDirectory: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const marker = path.join(dataDirectory, STARTING_FILE);
  const starting = yield* youngerThan(marker, START_GRACE);
  if (starting) {
    return;
  }
  yield* fs.makeDirectory(dataDirectory, { recursive: true });
  yield* fs.writeFileString(marker, "");
  yield* runDetached(["serve", `--${SERVER_FLAG}`, dataDirectory]);
});

const suggestOnce = Effect.fn("suggestOnce")(function* suggestOnce(
  dataDirectory: string,
  request: Request,
) {
  const context = yield* Layer.build(koganeClientLayer(dataDirectory));
  const client = Context.get(context, KoganeClient);
  return yield* client.Suggest(request);
}, Effect.scoped);

const restartServer = Effect.fn("restartServer")(function* restartServer(dataDirectory: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  yield* Effect.ignore(fs.remove(path.join(dataDirectory, ENDPOINT_FILE)));
  yield* startServer(dataDirectory);
  return NO_SUGGESTIONS;
});

const askServer = Effect.fn("askServer")(function* askServer(
  dataDirectory: string,
  request: Request,
) {
  const found = yield* suggestOnce(dataDirectory, request).pipe(
    Effect.timeoutOption(ANSWER_LIMIT),
    Effect.catchTag("RpcClientError", () => Effect.asSome(restartServer(dataDirectory))),
  );
  return Option.getOrElse(found, () => NO_SUGGESTIONS);
});

/** @internal */
export const ask = Effect.fn("ask")(function* ask(dataDirectory: string, request: Request) {
  const path = yield* Path.Path;
  const endpointFile = path.join(dataDirectory, ENDPOINT_FILE);
  const alive = yield* youngerThan(endpointFile, Duration.sum(IDLE_LIMIT, START_GRACE));
  if (!alive) {
    yield* startServer(dataDirectory);
    return Option.none<string>();
  }
  const suggestions = yield* askServer(dataDirectory, request);
  return pipe(
    Option.liftPredicate(suggestions, Arr.isReadonlyArrayNonEmpty),
    Option.map(suggestionsText),
  );
});
