import type { D1Database } from "@cloudflare/workers-types";
import { Context } from "effect";

/** @hime5 portfolio.star-songs.star-site.star-bindings */
export type StarBindings = Readonly<{
  STARS: D1Database;
  STARS_LIMITER: Pick<RateLimit, "limit">;
  ASSETS: Readonly<{
    fetch: (input: string, init: Readonly<{ method: string }>) => Promise<Response>;
  }>;
  VISITOR_SALT: string;
}>;

export class StarSite extends Context.Service<StarSite, StarBindings>()(
  "portfolio/star-songs/star-site.server/StarSite",
) {}
