import { drizzleD1Layer } from "@masseater.dev/plover/d1";
import { Effect, Layer, Option, Schema, pipe } from "effect";
import type { Context, Scope } from "effect";
import { HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http";

import { site } from "#/config/index.ts";
import { categories } from "#/entry/index.server.ts";
import type { CountsState, StarState } from "#/star-songs/star-state.ts";

import { StarSite } from "./star-site.server.ts";
import type { StarBindings } from "./star-site.server.ts";
import { StarsDb, addStar, read, readCounts, removeStar } from "./stars-store.server.ts";
import type { Change, Target } from "./stars-store.server.ts";
import { flooded, visitorOf } from "./visitor.server.ts";

/** @hime5 portfolio.star-songs.stars-routes.slug */
const Slug = Schema.String.check(Schema.isPattern(/^[\w-]+$/u));

const Category = Schema.Literals(categories);

/** @hime5 portfolio.star-songs.stars-routes.target-schema */
const TargetSchema = Schema.Struct({ category: Category, slug: Slug });

/** @hime5 portfolio.star-songs.stars-routes.category-params */
const CategoryParams = Schema.Struct({ category: Category });

/** @hime5 portfolio.stars-routes.server.counts-path */
const COUNTS_PATH: HttpRouter.PathInput = `${site.starsApiPath}/:category`;

/** @hime5 portfolio.stars-routes.server.target-path */
const TARGET_PATH: HttpRouter.PathInput = `${site.starsApiPath}/:category/:slug`;

/** @hime5 portfolio.stars-routes.server.missing */
const missing: StarState = { status: "missing" };

/** @hime5 portfolio.stars-routes.server.missing-counts */
const missingCounts: CountsState = { status: "missing" };

/** @hime5 portfolio.stars-routes.server.too-many */
const TOO_MANY = 429;

/** @hime5 portfolio.star-songs.stars-routes.needs */
type Needs = StarSite | StarsDb | HttpServerRequest.HttpServerRequest;

const exists = Effect.fn("stars.exists")(function* exists(target: Target) {
  const { ASSETS } = yield* StarSite;
  const request = yield* HttpServerRequest.HttpServerRequest;
  const page = pipe(
    HttpServerRequest.toURL(request),
    Option.map((url) => new URL(`/${target.category}/${target.slug}`, url).href),
  );
  if (Option.isNone(page)) {
    return false;
  }
  const response = yield* Effect.promise(() => ASSETS.fetch(page.value, { method: "HEAD" }));
  return response.ok;
});

const changed = Effect.fn("stars.change")(function* changed(target: Target, change: Change) {
  if (!(yield* exists(target))) {
    return missing;
  }
  const visitor = yield* visitorOf();
  yield* change(target, visitor);
  return yield* read(target, visitor);
});

const onTarget = <Failure, Requirement>(
  effect: (target: Target) => Effect.Effect<StarState, Failure, Requirement>,
): Effect.Effect<StarState, Failure, Requirement | HttpRouter.RouteContext> =>
  HttpRouter.schemaPathParams(TargetSchema).pipe(
    Effect.option,
    Effect.flatMap(Option.match({ onNone: () => Effect.succeed(missing), onSome: effect })),
  );

const answered = <Failure, Requirement>(
  effect: Effect.Effect<StarState | CountsState, Failure, Requirement>,
): Effect.Effect<HttpServerResponse.HttpServerResponse, Failure, Requirement> =>
  effect.pipe(Effect.map((body) => HttpServerResponse.jsonUnsafe(body)));

/** @hime5 portfolio.stars-routes.server.read-stars */
const readStars = onTarget((target) =>
  visitorOf().pipe(Effect.flatMap((visitor) => read(target, visitor))),
);

const written = (
  change: Change,
): Effect.Effect<HttpServerResponse.HttpServerResponse, never, Needs | HttpRouter.RouteContext> =>
  flooded().pipe(
    Effect.flatMap((over) => {
      if (over) {
        return Effect.succeed(HttpServerResponse.text("too many requests", { status: TOO_MANY }));
      }
      return answered(onTarget((target) => changed(target, change)));
    }),
  );

/** @hime5 portfolio.stars-routes.server.counts */
const counts = HttpRouter.schemaPathParams(CategoryParams).pipe(
  Effect.option,
  Effect.flatMap(
    Option.match({
      onNone: () => Effect.succeed(missingCounts),
      onSome: ({ category }): Effect.Effect<CountsState, never, StarsDb> => readCounts(category),
    }),
  ),
);

/**
 * @hime5 portfolio.stars-routes.server.stars-routes
 * @stability experimental
 */
export const starsRoutes = Layer.mergeAll(
  HttpRouter.add("GET", COUNTS_PATH, answered(counts)),
  HttpRouter.add("GET", TARGET_PATH, answered(readStars)),
  HttpRouter.add("PUT", TARGET_PATH, written(addStar)),
  HttpRouter.add("DELETE", TARGET_PATH, written(removeStar)),
);

const starsLayerOf = (bindings: StarBindings): Layer.Layer<StarSite | StarsDb> =>
  Layer.mergeAll(Layer.succeed(StarSite, bindings), drizzleD1Layer(StarsDb, bindings.STARS, {}));

/** @stability experimental */
export const starsContext = (
  bindings: StarBindings,
): Effect.Effect<Context.Context<StarSite | StarsDb>, never, Scope.Scope> =>
  Layer.build(starsLayerOf(bindings));

const starsLayer = (bindings: () => StarBindings): Layer.Layer<StarSite | StarsDb> =>
  Layer.unwrap(Effect.sync(() => starsLayerOf(bindings())));

/** @stability experimental */
export const servedStars = (
  bindings: () => StarBindings,
): Layer.Layer<never, never, HttpRouter.HttpRouter> =>
  starsRoutes.pipe(HttpRouter.provideRequest(starsLayer(bindings)));
