import { Effect, Layer, pipe } from "effect";
import { BrowserHost } from "effect/ui/html";

import { Nembrook } from "./ui/index.ts";

/** @hime5 nembrook.page.container */
const CONTAINER = "#app";

/** @hime5 nembrook.page.mounted */
const mounted = Effect.gen(function* run() {
  const container = yield* Effect.fromNullishOr(document.querySelector(CONTAINER));
  return BrowserHost.mount(Nembrook, {}, container);
});

pipe(Layer.unwrap(mounted), Layer.launch, Effect.runFork);
