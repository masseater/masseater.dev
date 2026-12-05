import { DATA_WORKER, YOUTUBE_RETENTION_DAYS } from "@masseater.dev/nimado";
import { Config, Console, DateTime, Effect } from "effect";
import { Command } from "effect/cli";

import { deleteWorkerVersion, listWorkerVersions } from "./beta-versions.ts";
import { expiredVersions } from "./versions.ts";

const pruneVersions = Effect.fn("data.prune")(function* pruneOld() {
  const accountId = yield* Config.String("CLOUDFLARE_ACCOUNT_ID");
  const now = yield* DateTime.now;
  const cutoff = now.pipe(DateTime.subtract({ days: YOUTUBE_RETENTION_DAYS }), DateTime.formatIso);
  const target = { accountId, workerId: DATA_WORKER };
  const versions = yield* listWorkerVersions(target);
  const expired = expiredVersions({ versions, cutoff });
  yield* Effect.forEach(expired, ({ id }) => deleteWorkerVersion(target, id), { concurrency: 1 });
  yield* Console.log(
    `${DATA_WORKER}: ${versions.length.toString()} 版のうち ${expired.length.toString()} 版を消した`,
  );
});

/** @internal */
export const pruneCommand = Command.make("prune", {}, () => pruneVersions());
