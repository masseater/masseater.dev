import { CredentialsFromEnv } from "@distilled.cloud/cloudflare/Credentials";
import { deleteDomain, deleteScript, listDomains } from "@distilled.cloud/cloudflare/workers";
import { runMain } from "@r_masseater/node-repo/node-main";
import { Config, Console, Effect, Layer } from "effect";
import { FetchHttpClient } from "effect/http";

/** @hime5 retire-worker.retire-worker-command.retire-worker */
const retireWorker = Effect.gen(function* retireWorker() {
  const accountId = yield* Config.String("CLOUDFLARE_ACCOUNT_ID");
  const worker = yield* Config.String("WORKER");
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
