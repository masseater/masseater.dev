import {
  deleteBetaWorkerVersion,
  listBetaWorkerVersions,
} from "@distilled.cloud/cloudflare/unstable/workers";
import { DATA_WORKER, YOUTUBE_RETENTION_DAYS } from "@masseater.dev/nimado";
import { Config, Console, DateTime, Effect, Stream } from "effect";
import { Command } from "effect/cli";

import { expiredVersions } from "./versions.ts";

const pruneVersions = Effect.fn("data.prune")(function* pruneOld() {
  const accountId = yield* Config.String("CLOUDFLARE_ACCOUNT_ID");
  const now = yield* DateTime.now;
  const cutoff = now.pipe(DateTime.subtract({ days: YOUTUBE_RETENTION_DAYS }), DateTime.formatIso);
  const versions = yield* Stream.runCollect(
    listBetaWorkerVersions.items({ accountId, workerId: DATA_WORKER }),
  );
  const expired = expiredVersions({ versions, cutoff });
  yield* Effect.forEach(
    expired,
    ({ id }) => deleteBetaWorkerVersion({ accountId, workerId: DATA_WORKER, versionId: id }),
    { concurrency: 1 },
  );
  yield* Console.log(
    `${DATA_WORKER}: ${versions.length.toString()} 版のうち ${expired.length.toString()} 版を消した`,
  );
});

/**
 * @hime5 nimado-collect.prune.prune-command
 * @internal
 */
export const pruneCommand = Command.make("prune", {}, () => pruneVersions());
