import type { Router, View } from "@effect/ui";
import { Layer, Option, pipe } from "effect";

import { implementations } from "#/shared/implementations/index.ts";
import type { Needs } from "#/shared/model/index.ts";

import { workerOf } from "./declaration.ts";
import type { PloverWorker } from "./declaration.ts";
import { pagesLayer } from "./pages.ts";
import type { Pages } from "./pages.ts";
import { rpcLayer } from "./rpc-layer.ts";
import { telemetryLayer } from "./telemetry.ts";

/** @stability experimental */
export interface ServerOptions<
  Name extends string,
  Model,
  Msg,
  Events,
  Elements extends View.Elements,
  Routes extends Router.Routes,
  LayerError,
> {
  readonly pages?: Pages<Name, Model, Msg, Events, Elements, Routes>;
  readonly layer: Layer.Layer<Needs, LayerError>;
}

/** @stability experimental */
export const server = <
  Name extends string,
  Model,
  Msg,
  Events,
  Elements extends View.Elements,
  Routes extends Router.Routes,
  LayerError,
>(
  options: ServerOptions<Name, Model, Msg, Events, Elements, Routes, LayerError>,
): PloverWorker => {
  const pages = pipe(Option.fromNullishOr(options.pages), Option.map(pagesLayer), Option.toArray);
  const served = Layer.mergeAll(Layer.empty, ...implementations);
  return workerOf(
    Layer.mergeAll(rpcLayer, telemetryLayer, ...pages).pipe(
      Layer.provide(served),
      Layer.provide(options.layer),
      Layer.orDie,
    ),
  );
};
