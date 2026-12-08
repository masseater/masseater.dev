import { D1, R2 } from "@alchemy.run/cloudflare";
import { JAPAN_BUCKET_HINT, JAPAN_DATABASE_HINT } from "@masseater.dev/cloudflare-account/japan";
import { sampledStackProps } from "@masseater.dev/cloudflare-account/traced-providers";
import { website } from "@masseater.dev/plover/stack";
import { RemovalPolicy, Stack } from "alchemy";
import { map } from "alchemy/Output";
import { Effect } from "effect";

import { APP_NAME, requireAppPrefix } from "./src/shared/config/app-name.ts";
import { SITE_HOST } from "./src/shared/config/site.ts";

/** @hime5 med-db.alchemy.run.sampling */
const SAMPLING = { traceSampleRate: 0.1, logSampleRate: 0.1 };

export default Stack(
  APP_NAME,
  sampledStackProps(SAMPLING),
  Effect.gen(function* stack() {
    yield* D1.Database("DBJapan", { primaryLocationHint: JAPAN_DATABASE_HINT }).pipe(
      RemovalPolicy.protect(),
    );
    const released = yield* R2.Bucket("Pages", {
      locationHint: JAPAN_BUCKET_HINT,
      domains: [],
    }).pipe(RemovalPolicy.protect());
    const { url } = yield* website("Web", {
      limits: { cpuMs: 1000 },
      domain: released.bucketName.pipe(map(() => SITE_HOST)),
      workersDev: false,
    });
    yield* requireAppPrefix;
    return { url };
  }),
);
