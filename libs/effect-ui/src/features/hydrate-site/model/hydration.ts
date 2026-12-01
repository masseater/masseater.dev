import type { Component, View } from "@effect/ui";
import { HtmlHydrate } from "@effect/ui/html";
import type { BrowserHost, Html } from "@effect/ui/html";
import { Effect, Layer, Schema } from "effect";
import type { Cause } from "effect";

/** @msch site-state-selector */
const STATE = "#state";

/** @msch site-container-selector */
const CONTAINER = "#app";

/** The state the server wrote into `#state`: the deferred queries and Layers, whether the page was prerendered, and each query's entries. */
export const SiteState = Schema.StructWithRest(
  Schema.Struct({
    "~deferred": Schema.String.pipe(Schema.Array, Schema.optional),
    "~static": Schema.optional(Schema.Boolean),
    "~key": Schema.optional(Schema.String),
  }),
  [Schema.Record(Schema.String, Schema.Unknown)],
);

const decodeState = Schema.decodeUnknownEffect(Schema.fromJsonString(SiteState));

/** The server-rendered page: the element it was rendered into, the text of its state and the state decoded. */
export interface RenderedPage {
  readonly container: Element;
  readonly text: string;
  readonly state: typeof SiteState.Type;
}

/**
 * Reads the server-rendered page from `#app` and its state from `#state`.
 *
 * @stability experimental
 */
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

/**
 * Hydrates the page that `read` returns.
 *
 * @stability experimental
 */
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

/**
 * Hydrates the server-rendered page in `#app` with the state in `#state`.
 *
 * @stability experimental
 */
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
