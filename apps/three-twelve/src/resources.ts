import { Containers, RateLimit } from "@alchemy.run/cloudflare";
import { japanBucket } from "@masseater.dev/cloudflare-account/japan-bucket";
import davey from "@snazzah/davey/package.json" with { type: "json" };
import { Build } from "alchemy/Command";
import { Effect, Hash, Option } from "effect";

import { APP_NAME, PREFIX } from "#/app-name.ts";
import { PLAYER_IMAGE } from "#/config/index.ts";

/** @hime5 three-twelve.resources.bundle-dir */
const BUNDLE_DIR = "dist/player";

/** @hime5 three-twelve.resources.requests-per-minute */
const REQUESTS_PER_MINUTE = 30;

/** @hime5 three-twelve.resources.limiter */
export const LIMITER = RateLimit("LIMITER", {
  namespaceId: Math.abs(Hash.string(APP_NAME)),
  simple: { limit: REQUESTS_PER_MINUTE, period: 60 },
});

/** @hime5 three-twelve.resources.audio */
export const Audio = japanBucket("Audio", {
  name: `${PREFIX}audio`,
  lifecycleRules: Option.none(),
});

export const PlayerImage = Containers.Container(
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
