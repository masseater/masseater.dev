import { Effect, Schema, Stream, pipe } from "effect";
import type { Scope } from "effect";

const taggedError = Schema.TaggedError;

class ScreenLockRefused extends taggedError<ScreenLockRefused, { readonly brand: unique symbol }>()(
  "ScreenLockRefused",
  { message: Schema.String },
) {}

const refused = (cause: unknown): ScreenLockRefused =>
  ScreenLockRefused.make({ message: String(cause) });

/** @hime5 kikite.screen-hold.lock-screen */
const lockScreen = Effect.acquireRelease(
  Effect.tryPromise({ try: () => navigator.wakeLock.request("screen"), catch: refused }),
  (sentinel) => Effect.ignore(Effect.tryPromise({ try: () => sentinel.release(), catch: refused })),
);

/** @hime5 kikite.screen-hold.became-visible */
const becameVisible = pipe(
  Stream.fromEventListener(document, "visibilitychange"),
  Stream.filter(() => document.visibilityState === "visible"),
);

/** @hime5 kikite.screen-hold.holding */
const holding = pipe(
  Stream.concat(Stream.make(true), becameVisible),
  Stream.runForEach(() => Effect.ignore(lockScreen)),
);

/** @hime5 kikite.screen-hold.hold-screen */
export const holdScreen: Effect.Effect<void, never, Scope.Scope> = holding.pipe(
  Effect.forkScoped,
  Effect.asVoid,
  Effect.when(Effect.sync(() => "wakeLock" in navigator)),
  Effect.asVoid,
);
