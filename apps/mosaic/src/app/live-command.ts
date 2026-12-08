import { warn } from "@r_masseater/node-repo/github-workflow";
import { runMain } from "@r_masseater/node-repo/node-main";
import { CHARACTERS, manifestPath } from "@thumb-mosaic/mosaic";
import { Effect, FileSystem, Option, Path, Schedule } from "effect";
import { HttpClient, HttpClientResponse } from "effect/http";

import { BASE_PATH } from "#/shared/config/index.ts";

/** @hime5 mosaic.live-command.origin */
const ORIGIN = `https://masseater.dev${BASE_PATH}`;

/** @hime5 mosaic.live-command.retries */
const RETRIES = 3;

/** @hime5 mosaic.live-command.published */
const PUBLISHED = "../../public";

const fetched = Effect.fn("fetched")(function* fetched(file: string) {
  const client = yield* HttpClient.HttpClient;
  const response = yield* client.get(`${ORIGIN}/${file}`);
  const ok = yield* HttpClientResponse.filterStatusOk(response);
  const text = yield* ok.text;
  return text;
});

const retried = (
  file: string,
): Effect.Effect<string, Effect.Error<ReturnType<typeof fetched>>, HttpClient.HttpClient> =>
  fetched(file).pipe(Effect.retry(Schedule.recurs(RETRIES)));

const published = Effect.fn("published")(function* published(file: string, text: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const root = path.resolve(import.meta.dirname, PUBLISHED);
  const target = path.join(root, file);
  yield* fs.makeDirectory(path.dirname(target), { recursive: true });
  yield* fs.writeFileString(target, text);
});

const prerendered = Effect.fn("prerendered")(function* prerendered(slug: string) {
  const manifest = yield* retried(manifestPath(slug)).pipe(Effect.option);
  yield* Option.match(manifest, {
    onNone: () => warn(`${slug} has no published manifest, so its pages have no card image`),
    onSome: (text) => published(manifestPath(slug), text),
  });
});

/** @hime5 mosaic.live-command.live */
const live = Effect.forEach(CHARACTERS, ({ slug }) => prerendered(slug), {
  concurrency: 1,
  discard: true,
});

export const runLive = (): void => {
  runMain("mosaic-live")(live);
};
