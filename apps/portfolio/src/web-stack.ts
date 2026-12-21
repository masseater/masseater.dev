import { Workers } from "@alchemy.run/cloudflare";
import type { InferEnv } from "@alchemy.run/cloudflare";
import { japanDatabase } from "@masseater.dev/cloudflare-account/japan-database";
import { website } from "@masseater.dev/plover/stack";
import { makeRandom, Stage } from "alchemy";
import { Effect, Hash, Option } from "effect";

import { site } from "#/config/index.ts";

import { APP_NAME } from "./app-name.ts";

/**
 * @hime5 portfolio.web-stack.domain
 * @internal
 */
export const DOMAIN = new URL(site.url).hostname;

/**
 * @hime5 portfolio.web-stack.production-stage
 * @internal
 */
export const PRODUCTION_STAGE = "prod";

/** @hime5 portfolio.web-stack.star-writes-per-minute */
const STAR_WRITES_PER_MINUTE = 20;

/** @hime5 portfolio.web-stack.stars-limiter */
const STARS_LIMITER = Workers.RateLimit("STARS_LIMITER", {
  namespaceId: Math.abs(Hash.string(`${APP_NAME}-stars`)),
  simple: { limit: STAR_WRITES_PER_MINUTE, period: 60 },
});

/**
 * @hime5 portfolio.web-stack.web
 * @internal
 */
export const web = Effect.gen(function* web() {
  const production = (yield* Stage) === PRODUCTION_STAGE;
  const STARS = yield* japanDatabase("Stars", { migrations: "./drizzle", name: Option.none() });
  const VISITOR_SALT = yield* makeRandom("VisitorSalt");
  return yield* website("Web", {
    limits: { cpuMs: 200 },
    ...(production && { domain: { name: DOMAIN, redirects: [`www.${DOMAIN}`] } }),
    env: { STARS, STARS_LIMITER, VISITOR_SALT },
  });
});

/** @internal */
export type WebEnv = InferEnv<typeof web>;
