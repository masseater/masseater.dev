import type { Component, View } from "@effect/ui";
import { HtmlHydrate } from "@effect/ui/html";
import type { BrowserHost, Html } from "@effect/ui/html";
import { Effect, Layer, Schema, String as Str } from "effect";
import type { Cause } from "effect";

import { ssrReport } from "./ssr-report.ts";

const STATE = "#state";

const CONTAINER = "#app";

const StateSchema = Schema.StructWithRest(
  Schema.Struct({
    "~deferred": Schema.String.pipe(Schema.Array, Schema.optional),
    "~static": Schema.optional(Schema.Boolean),
    "~key": Schema.optional(Schema.String),
  }),
  [Schema.Record(Schema.String, Schema.Unknown)],
);

const decodeState = Schema.decodeUnknownEffect(Schema.fromJsonString(StateSchema));

const reported = (text: string, state: typeof StateSchema.Type): Effect.Effect<void> => {
  const { deferredQueries, deferredLayers, static: prerendered } = ssrReport(state);
  return Effect.annotateCurrentSpan({
    "plover.ssr.state_bytes": Str.length(text),
    "plover.ssr.deferred_query_count": deferredQueries.length,
    "plover.ssr.deferred_queries": deferredQueries,
    "plover.ssr.deferred_layers": deferredLayers,
    "plover.ssr.static": prerendered,
  });
};

/**
 * Hydrates the server-rendered page in `#app` with the state in `#state`, inside a `plover.hydrate`
 * span that records the size of the state and every query and Layer the server left to the client.
 *
 * @internal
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
> =>
  Layer.unwrap(
    Effect.gen(function* page() {
      const stateText = yield* Effect.fromNullishOr(document.querySelector(STATE));
      const container = yield* Effect.fromNullishOr(document.querySelector(CONTAINER));
      const text = stateText.textContent;
      const state = yield* decodeState(text);
      yield* reported(text, state);
      return HtmlHydrate.hydrate(app, props, container, state);
    }).pipe(Effect.withSpan("plover.hydrate")),
  );
