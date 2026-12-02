import { deleteScript, listScripts } from "@distilled.cloud/cloudflare/workers";
import { runMainWith } from "@r_masseater/masseater-utils/node-main";
import { Array as Arr, Config, Console, Effect, Stream } from "effect";

import { requestedNames } from "#/features/manage-repositories/index.ts";
import { cloudflare } from "#/shared/lib/cloudflare-layer.ts";

const deleteWorkers = Effect.gen(function* deleteWorkers() {
  const accountId = yield* Config.String("CLOUDFLARE_ACCOUNT_ID");
  const names = yield* requestedNames("WORKERS");
  const present = yield* listScripts
    .items({ accountId })
    .pipe(Stream.runCollect, Effect.map(Arr.map(({ id }) => id)));
  yield* Effect.forEach(
    Arr.difference(names, present),
    (name) => Console.log(`${name} does not exist`),
    { concurrency: 1, discard: true },
  );
  yield* Effect.forEach(
    Arr.intersection(names, present),
    (name) =>
      deleteScript({ accountId, scriptName: name }).pipe(
        Effect.andThen(Console.log(`deleted ${name}`)),
      ),
    { concurrency: 1, discard: true },
  );
  const remaining = yield* listScripts
    .items({ accountId })
    .pipe(Stream.runCollect, Effect.map(Arr.map(({ id }) => id)));
  yield* Console.log(`still present: ${Arr.join(Arr.intersection(names, remaining), ",")}`);
});

export const runDeleteWorkers = (): void => {
  runMainWith({ serviceName: "delete-workers", services: cloudflare })(deleteWorkers);
};
