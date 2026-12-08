import { Effect, Schema } from "effect";

const taggedError = Schema.TaggedError;

export class Unreadable extends taggedError<Unreadable, { readonly brand: unique symbol }>()(
  "Unreadable",
  { source: Schema.String, failure: Schema.String },
) {}

export const readingFrom =
  (source: string) =>
  <Value, Failure extends Error, Context>(
    effect: Effect.Effect<Value, Failure, Context>,
  ): Effect.Effect<Value, Unreadable, Context> =>
    Effect.mapError(effect, (failure) =>
      Unreadable.make({ source, failure: `${failure.name}: ${failure.message}` }),
    );
