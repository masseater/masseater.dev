import { Effect, Schema } from "effect";

const taggedError = Schema.TaggedError;

export class BrowserFailure extends taggedError<
  BrowserFailure,
  { readonly brand: unique symbol }
>()("BrowserFailure", { message: Schema.String }) {}

export const inBrowser = <Value>(run: () => Promise<Value>): Effect.Effect<Value, BrowserFailure> =>
  Effect.tryPromise({
    try: run,
    catch: (cause) => BrowserFailure.make({ message: String(cause) }),
  });
