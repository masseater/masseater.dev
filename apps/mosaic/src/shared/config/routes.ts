import { Route } from "@effect/ui";
import { CHARACTERS } from "@thumb-mosaic/mosaic";
import { Array as Arr, Effect, Schema, pipe } from "effect";

const DEFAULT_SEED = 0;
const SLUGS = pipe(
  CHARACTERS,
  Arr.map(({ slug }) => slug),
);
const Slug = { slug: Schema.Literals(SLUGS) };
const zeroSeed = Effect.succeed(DEFAULT_SEED);
const SeedOrZero = Schema.Int.pipe(Schema.withDecodingDefaultKey(zeroSeed));

/** @stability experimental */
export const AppRoute = Route.union({
  Gallery: Route.make("/"),
  NotFound: Route.make("/404"),
  Credits: Route.make("/:slug/credits", {
    params: Slug,
    search: {
      seed: SeedOrZero,
    },
  }),
  Mosaic: Route.make("/:slug", { params: Slug, search: { seed: Schema.optional(Schema.Int) } }),
  Unknown: Route.make("/*"),
});

/** @stability experimental */
export type AppRouteType = typeof AppRoute.Type;

/** @stability experimental */
export const MosaicRoute = AppRoute.subset(["Mosaic"]);

/** @stability experimental */
export const CreditsRoute = AppRoute.subset(["Credits"]);

/** @stability experimental */
export const PRERENDERED: readonly string[] = [
  AppRoute.print(AppRoute.Gallery()),
  ...pipe(
    SLUGS,
    Arr.flatMap((slug) => [
      AppRoute.print(AppRoute.Mosaic({ params: { slug }, search: {} })),
      AppRoute.print(AppRoute.Credits({ params: { slug }, search: {} })),
    ]),
  ),
];
