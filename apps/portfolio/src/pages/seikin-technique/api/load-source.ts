import { Query } from "@effect/ui";
import { Effect, Option, Schema } from "effect";

import { effectLoader } from "#/features/dance-stage/index.ts";

/** @stability experimental */
export class LoadSource extends Query.Service<LoadSource>()("portfolio/LoadSource", {
  args: { slug: Schema.String },
  success: Schema.Option(Schema.String),
  staleTime: "Infinity",
}) {
  public static readonly layer = this.toLayer(
    Effect.succeed(({ slug }: Readonly<{ slug: string }>) =>
      Option.match(effectLoader(slug), {
        onNone: () => Effect.succeedNone,
        onSome: Effect.map(Option.some),
      }),
    ),
  );
}
