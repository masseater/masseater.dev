import { layer as workersTracing } from "@r_masseater/masseater-utils/workers-tracing/effect";
import { Context, Effect, Layer, Option, Schema, pipe } from "effect";
import { HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http";

import { categories } from "#/entities/entry/index.server.ts";
import type { CountsState, StarState } from "#/features/star-songs/model/star-state.ts";
import { site } from "#/shared/config/index.ts";

import { StarSite } from "./star-site.server.ts";
import type { StarBindings } from "./star-site.server.ts";
import { StarsDb, addStar, read, readCounts, removeStar, starsDbOf } from "./stars-store.server.ts";
import type { Change, Target } from "./stars-store.server.ts";
import { flooded, visitorOf } from "./visitor.server.ts";

const Slug = Schema.String.check(Schema.isPattern(/^[\w-]+$/u));

const Category = Schema.Literals(categories);

const TargetSchema = Schema.Struct({ category: Category, slug: Slug });

const CategoryParams = Schema.Struct({ category: Category });

const COUNTS_PATH: HttpRouter.PathInput = `${site.starsApiPath}/:category`;

const TARGET_PATH: HttpRouter.PathInput = `${site.starsApiPath}/:category/:slug`;

const missing: StarState = { status: "missing" };

const missingCounts: CountsState = { status: "missing" };

const TOO_MANY = 429;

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

const counts = HttpRouter.schemaPathParams(CategoryParams).pipe(
  Effect.option,
  Effect.flatMap(
    Option.match({
      onNone: () => Effect.succeed(missingCounts),
      onSome: ({ category }): Effect.Effect<CountsState, never, StarsDb> => readCounts(category),
    }),
  ),
);

const routes = Layer.mergeAll(
  HttpRouter.add("GET", COUNTS_PATH, answered(counts)),
  HttpRouter.add("GET", TARGET_PATH, answered(readStars)),
  HttpRouter.add("PUT", TARGET_PATH, written(addStar)),
  HttpRouter.add("DELETE", TARGET_PATH, written(removeStar)),
);

/** @stability experimental */
export type Handle = (request: Request) => Promise<Response>;

const { handler } = HttpRouter.toWebHandler(routes.pipe(Layer.provide(workersTracing)), {
  disableLogger: true,
});

const contextOf = (bindings: StarBindings): Context.Context<StarSite | StarsDb> =>
  Context.make(StarSite, bindings).pipe(Context.add(StarsDb, starsDbOf(bindings.STARS)));

/** @stability experimental */
export const handleStars =
  (bindings: StarBindings): Handle =>
  (request) =>
    handler(request, contextOf(bindings));
