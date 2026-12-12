import { Containers, Workers } from "@alchemy.run/cloudflare";
import { japanBucket } from "@masseater.dev/cloudflare-account/japan-bucket";
import { sampledStackProps } from "@masseater.dev/cloudflare-account/traced-providers";
import davey from "@snazzah/davey/package.json" with { type: "json" };
import { Stack } from "alchemy";
import { Build } from "alchemy/Command";
import { Effect, Hash, Option } from "effect";

import { APP_NAME, PREFIX, requireAppPrefix } from "./src/app-name.ts";
import { BASE_PATH, CRON, PLAYER_IMAGE, ZONE } from "./src/config/index.ts";

/** @hime5 three-twelve.alchemy.run.bundle-dir */
const BUNDLE_DIR = "dist/player";

/** @hime5 three-twelve.alchemy.run.requests-per-minute */
const REQUESTS_PER_MINUTE = 30;

/** @hime5 three-twelve.alchemy.run.limiter */
const LIMITER = Workers.RateLimit("LIMITER", {
  namespaceId: Math.abs(Hash.string(APP_NAME)),
  simple: { limit: REQUESTS_PER_MINUTE, period: 60 },
});

const PlayerImage = Containers.Container(
  PLAYER_IMAGE,
  Effect.gen(function* playerImage() {
    const { outdir } = yield* Build("PlayerBundle", {
      command: "vp pack",
      outdir: BUNDLE_DIR,
      memo: {
        include: [
          "src/player/**",
          "src/play-voice/**",
          "src/outcome/**",
          "src/config/**",
          "*.ts",
          "package.json",
        ],
        exclude: ["**/*.test.ts", "alchemy.run.ts"],
      },
    });
    return {
      schedulingPolicy: "durable_object" as const,
      context: outdir,
      dockerfile: "Containerfile",
      build: { args: { DAVEY_VERSION: davey.version } },
    };
  }),
);

/** @hime5 three-twelve.alchemy.run.sampling */
const SAMPLING = { traceSampleRate: 0.05, logSampleRate: 0.1 };

export default Stack(
  APP_NAME,
  sampledStackProps(SAMPLING),
  Effect.gen(function* stack() {
    const AUDIO = yield* japanBucket("Audio", {
      name: `${PREFIX}audio`,
      lifecycleRules: Option.none(),
    });
    const { url } = yield* Workers.Worker("ThreeTwelve", {
      limits: { cpuMs: 200 },
      name: `${PREFIX}worker`,
      main: "./src/three-twelve.ts",
      logpush: true,
      workersDev: false,
      crons: [CRON],
      routes: [{ pattern: `${ZONE}${BASE_PATH}/*`, zoneName: ZONE }],
      env: {
        PLAYER: Workers.DurableObject("Player", { containers: [PlayerImage] }),
        AUDIO,
        LIMITER,
      },
    });
    yield* requireAppPrefix;
    return { url };
  }),
);
