import { CredentialsFromEnv } from "@distilled.cloud/cloudflare/Credentials";
import { deleteBucket, deleteObjects, listObjects } from "@distilled.cloud/cloudflare/r2";
import { deleteDomain, deleteScript, listDomains } from "@distilled.cloud/cloudflare/workers";
import { runMain } from "@r_masseater/node-repo/node-main";
import { Array as Arr, Config, Console, Effect, Layer, Option, pipe } from "effect";
import { FetchHttpClient } from "effect/http";

/** @hime5 retire-worker.retire-worker-command.page-size */
const PAGE_SIZE = 1000;

/** @hime5 retire-worker.retire-worker-command.keys-of */
const keysOf = Effect.fn("keysOf")(function* keysOf(accountId: string, bucketName: string) {
  const { result } = yield* listObjects({ accountId, bucketName, perPage: PAGE_SIZE });
  return pipe(
    result,
    Arr.map(({ key }) => Option.fromNullishOr(key)),
    Arr.getSomes,
  );
});

/** @hime5 retire-worker.retire-worker-command.retire-bucket */
const retireBucket = Effect.fn("retireBucket")(function* retireBucket(
  accountId: string,
  bucketName: string,
) {
  let keys = yield* keysOf(accountId, bucketName);
  while (Arr.isReadonlyArrayNonEmpty(keys)) {
    yield* deleteObjects({ accountId, bucketName, body: keys });
    yield* Console.log(`deleted ${keys.length} objects from ${bucketName}`);
    keys = yield* keysOf(accountId, bucketName);
  }
  yield* deleteBucket({ accountId, bucketName });
  yield* Console.log(`deleted bucket ${bucketName}`);
});

/** @hime5 retire-worker.retire-worker-command.retire-script */
const retireScript = Effect.fn("retireScript")(function* retireScript(
  accountId: string,
  worker: string,
) {
  const keepScript = yield* Config.Boolean("KEEP_SCRIPT").pipe(Config.withDefault(false));
  const domains = yield* listDomains({ accountId, service: worker });
  yield* Effect.forEach(
    domains.result,
    ({ id, hostname }) =>
      deleteDomain({ accountId, domainId: id }).pipe(
        Effect.andThen(Console.log(`deleted domain ${hostname}`)),
      ),
    { concurrency: 1, discard: true },
  );
  yield* deleteScript({ accountId, scriptName: worker, force: true }).pipe(
    Effect.andThen(Console.log(`deleted worker ${worker}`)),
    Effect.when(Effect.succeed(!keepScript)),
  );
});

/** @hime5 retire-worker.retire-worker-command.retire-worker */
const retireWorker = Effect.gen(function* retireWorker() {
  const accountId = yield* Config.String("CLOUDFLARE_ACCOUNT_ID");
  const worker = yield* Config.option(Config.String("WORKER"));
  const bucket = yield* Config.option(Config.String("BUCKET"));
  yield* worker.pipe(
    Option.map((name) => retireScript(accountId, name)),
    Option.getOrElse(() => Effect.void),
  );
  yield* bucket.pipe(
    Option.map((name) => retireBucket(accountId, name)),
    Option.getOrElse(() => Effect.void),
  );
});

/** @hime5 retire-worker.retire-worker-command.services */
const services = CredentialsFromEnv.pipe(Layer.provideMerge(FetchHttpClient.layer));

export const runRetireWorker = (): void => {
  services.pipe(
    Layer.build,
    Effect.flatMap((context) => Effect.provideContext(retireWorker, context)),
    Effect.scoped,
    runMain("retire-worker"),
  );
};
