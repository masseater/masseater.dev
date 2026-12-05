import { Effect } from "effect";
import { HttpClient } from "effect/http";

/** @stability experimental */
export const withHttpClient = <Args, Value, Failure>(
  load: (args: Args) => Effect.Effect<Value, Failure, HttpClient.HttpClient>,
): Effect.Effect<(args: Args) => Effect.Effect<Value, Failure>, never, HttpClient.HttpClient> =>
  HttpClient.HttpClient.pipe(
    Effect.service,
    Effect.map(
      (client) => (args: Args) =>
        load(args).pipe(Effect.provideService(HttpClient.HttpClient, client)),
    ),
  );
