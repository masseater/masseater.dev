import { BrowserHost } from "@effect/ui/html";
import { Effect, Layer, pipe } from "effect";

import { Nembrook } from "./ui/nembrook.ts";

const CONTAINER = "#app";

const mounted = Effect.gen(function* run() {
  const container = yield* Effect.fromNullishOr(document.querySelector(CONTAINER));
  return BrowserHost.mount(Nembrook, {}, container);
});

pipe(Layer.unwrap(mounted), Layer.launch, Effect.runFork);
