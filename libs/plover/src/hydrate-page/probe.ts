import type { OtelTracer } from "@effect/opentelemetry/OtelTracer";
import { Boolean as Bool, Effect, Layer, Option, pipe } from "effect";
import { FetchHttpClient, HttpClient, HttpClientRequest } from "effect/http";

import { probePath } from "#/config/index.ts";
import { base } from "#/remotes/index.ts";
import { PROBE_META } from "#/source-maps/index.ts";

import { telemetryLayer } from "./telemetry.ts";
import type { BrowserOptions } from "./telemetry.ts";

export type { BrowserOptions } from "./telemetry.ts";

/** @hime5 plover.probe.target */
const TARGET = Option.getOrUndefined(Option.none<unknown>());

const isTarget = (value: unknown): value is { readonly tag: string } => value === TARGET;

/**
 * Reads a property of `undefined`, as a mistake in an app would, so that
 * the browser throws a TypeError at this line.
 */
const thrown = (): string => {
  if (isTarget(TARGET)) {
    return TARGET.tag;
  }
  return "";
};

const isProbePage = (): boolean =>
  pipe(
    Option.fromNullishOr(globalThis.document.querySelector(`meta[name="${PROBE_META}"]`)),
    Option.isSome,
  );

/**
 * What the page of the probe does once its measurement runs: throws a
 * TypeError nobody catches, then calls the command that dies on the Worker.
 *
 * @internal
 */
const probeLayer: Layer.Layer<never> = Layer.effectDiscard(
  Effect.gen(function* probe() {
    yield* Effect.sync(() => {
      globalThis.queueMicrotask(() => {
        thrown();
      });
    });
    const client = yield* HttpClient.HttpClient;
    yield* client.execute(HttpClientRequest.post(probePath(base))).pipe(Effect.ignore);
  }),
).pipe(Layer.provide(FetchHttpClient.layer));

/**
 * Launches the app with the measurement of the page, or the probe instead
 * of the app on the page of the probe.
 *
 * @internal
 */
export const launchedWith =
  (options: BrowserOptions) =>
  <Failure>(app: Layer.Layer<never, Failure, OtelTracer>): Effect.Effect<never, Failure> =>
    Effect.suspend(() => {
      const chosen = Bool.match(isProbePage(), { onTrue: () => probeLayer, onFalse: () => app });
      return chosen.pipe(Layer.provide(telemetryLayer(options)), Layer.launch);
    });
