import { Effect, Option, Schema } from "effect";
import { Query } from "effect/ui";

import { effectLoader } from "#/dance-stage/index.ts";

/** @stability experimental */
export class LoadSource extends Query.Service<LoadSource>()("portfolio/LoadSource", {
  args: { slug: Schema.String },
  success: Schema.Option(Schema.String),
  staleTime: "Infinity",
}) {}

/**
 * @hime5 portfolio.load-source.load-source-layer
 * @stability experimental
 */
export const loadSourceLayer = LoadSource.toLayer(
  Effect.succeed(({ slug }: Readonly<{ slug: string }>) =>
    Option.match(effectLoader(slug), {
      onNone: () => Effect.succeedNone,
      onSome: Effect.map(Option.some),
    }),
  ),
);
