import type { Component, View } from "@effect/ui";
import { HtmlHydrate } from "@effect/ui/html";
import type { BrowserHost, Html } from "@effect/ui/html";
import { Effect, Layer, Schema } from "effect";
import type { Cause } from "effect";

const STATE = "#state";

const CONTAINER = "#app";

/** @stability experimental */
export const SiteState = Schema.StructWithRest(
  Schema.Struct({
    "~deferred": Schema.String.pipe(Schema.Array, Schema.optional),
    "~static": Schema.optional(Schema.Boolean),
    "~key": Schema.optional(Schema.String),
  }),
  [Schema.Record(Schema.String, Schema.Unknown)],
);

const decodeState = Schema.decodeUnknownEffect(Schema.fromJsonString(SiteState));

/** @stability experimental */
export interface RenderedPage {
  readonly container: Element;
  readonly text: string;
  readonly state: typeof SiteState.Type;
}

/** @stability experimental */
export const renderedPage: Effect.Effect<
  RenderedPage,
  Schema.SchemaError | Cause.NoSuchElementError
> = Effect.gen(function* page() {
  const stateText = yield* Effect.fromNullishOr(document.querySelector(STATE));
  const container = yield* Effect.fromNullishOr(document.querySelector(CONTAINER));
  const text = stateText.textContent;
  const state = yield* decodeState(text);
  return { container, text, state };
});

/** @stability experimental */
export const hydrationOf = <
  Name extends string,
  Props,
  Model,
  Msg,
  Events,
  Services,
  Elements extends View.Elements,
  PropsError,
  PropsServices,
  ReadError,
>(
  app: Component.Members<Name, Props, Model, Msg, Events, Services, Elements, unknown> &
    BrowserHost.HtmlRoot<Elements>,
  props: Effect.Effect<Props, PropsError, PropsServices>,
  read: Effect.Effect<RenderedPage, ReadError>,
): Layer.Layer<never, PropsError | ReadError, Exclude<Services | PropsServices, Html.Host>> =>
  Layer.unwrap(
    read.pipe(
      Effect.map(({ container, state }) => HtmlHydrate.hydrate(app, props, container, state)),
    ),
  );

/** @stability experimental */
export const hydration = <
  Name extends string,
  Props,
  Model,
  Msg,
  Events,
  Services,
  Elements extends View.Elements,
  PropsError,
  PropsServices,
>(
  app: Component.Members<Name, Props, Model, Msg, Events, Services, Elements, unknown> &
    BrowserHost.HtmlRoot<Elements>,
  props: Effect.Effect<Props, PropsError, PropsServices>,
): Layer.Layer<
  never,
  PropsError | Schema.SchemaError | Cause.NoSuchElementError,
  Exclude<Services | PropsServices, Html.Host>
> => hydrationOf(app, props, renderedPage);
