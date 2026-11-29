import type { Router, View } from "@effect/ui";
import { BrowserRouter } from "@effect/ui/html";
import type { Html } from "@effect/ui/html";
import { Layer, pipe } from "effect";
import type { Cause, Effect, Schema } from "effect";

import { hydration } from "./hydration.ts";
import type { SiteApp } from "./site-app.ts";

/** @stability experimental */
export interface HydrateSiteOptions<
  Name extends string,
  Model,
  Msg,
  Events,
  Services,
  Elements extends View.Elements,
  Routes extends Router.Routes,
  PropsError,
> {
  readonly app: SiteApp<Name, Model, Msg, Events, Services, Elements, Routes>;
  readonly routes: Routes;
  readonly props: Effect.Effect<{ readonly route: Routes["Type"] }, PropsError, Router.Services>;
}

/** @stability experimental */
export const hydrateSite = <
  Name extends string,
  Model,
  Msg,
  Events,
  Services,
  Elements extends View.Elements,
  Routes extends Router.Routes,
  PropsError,
>(
  options: HydrateSiteOptions<Name, Model, Msg, Events, Services, Elements, Routes, PropsError>,
): Effect.Effect<
  never,
  PropsError | Schema.SchemaError | Cause.NoSuchElementError,
  Exclude<Exclude<Services | Router.Services, Html.Host>, Router.Services>
> =>
  pipe(
    hydration(options.app, options.props),
    Layer.provide(BrowserRouter.layer({ routes: options.routes, base: import.meta.env.BASE_URL })),
    Layer.launch,
  );
