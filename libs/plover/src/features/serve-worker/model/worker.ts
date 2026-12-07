import { Array as Arr, Layer, Option, pipe } from "effect";
import type { HttpRouter } from "effect/http";

import { registryLayer } from "#/shared/atom/index.ts";
import { apps, implementations } from "#/shared/implementations/index.ts";
import type { Needs } from "#/shared/model/index.ts";

import { workerOf } from "./declaration.ts";
import type { PloverWorker } from "./declaration.ts";
import { frameworkLayer } from "./framework-layer.ts";
import { loginRoutes } from "./login-routes.ts";
import { pagesLayer } from "./pages.ts";
import { privateGuarded } from "./private-guard.ts";
import type { Fetch, OpenPath } from "./private-guard.ts";

/** @stability experimental */
export type ServerProvides<LayerError> = Layer.Layer<Needs, LayerError>;

/** @stability experimental */
export type ServerRoutes<HttpError> = Layer.Layer<never, HttpError, HttpRouter.HttpRouter | Needs>;

/** @stability experimental */
export type ServerOptions<LayerError, HttpError> = ([Needs] extends [never]
  ? { readonly layer?: ServerProvides<LayerError> }
  : { readonly layer: ServerProvides<LayerError> }) & {
  readonly http?: ServerRoutes<HttpError>;
  readonly open?: readonly OpenPath[];
};

interface Parts<LayerError, HttpError> {
  readonly layer?: ServerProvides<LayerError> | undefined;
  readonly http?: ServerRoutes<HttpError> | undefined;
  readonly open?: readonly OpenPath[] | undefined;
}

const routesOf = <HttpError>(http: ServerRoutes<HttpError> | undefined): ServerRoutes<HttpError> =>
  pipe(
    Option.fromUndefinedOr(http),
    Option.getOrElse((): ServerRoutes<HttpError> => Layer.empty),
  );

const neededOf = <LayerError>(
  layer: ServerProvides<LayerError> | undefined,
): Layer.Layer<Needs, LayerError> =>
  Layer.mergeAll(Layer.empty, ...Option.toArray(Option.fromUndefinedOr(layer)));

const servedLayer = Layer.mergeAll(registryLayer, ...implementations);

const loginPage = pipe(
  apps,
  Arr.findFirst((app) => Option.fromUndefinedOr(app.login)),
  Option.map(({ path }) => path),
);

const isPrivate = pipe(
  apps,
  Arr.some((app) => app.visibility === "private"),
);

const guardedBy =
  (open: readonly OpenPath[]) =>
  (fetch: Fetch): Fetch => {
    if (isPrivate) {
      return privateGuarded({ page: loginPage, open })(fetch);
    }
    return fetch;
  };

const workerFrom = <LayerError, HttpError>({
  layer,
  http,
  open = [],
}: Parts<LayerError, HttpError>): PloverWorker => {
  const routes = Layer.mergeAll(
    frameworkLayer,
    loginRoutes(Option.isSome(loginPage)),
    pagesLayer,
    routesOf(http),
  );
  const needed = neededOf(layer);
  return workerOf(
    routes.pipe(Layer.provide(servedLayer), Layer.provide(needed), Layer.orDie),
    guardedBy(open),
  );
};

/** @stability experimental */
export const server = <LayerError = never, HttpError = never>(
  options: ServerOptions<LayerError, HttpError>,
): PloverWorker => workerFrom(options);
