import type { Component, View } from "@effect/ui";
import { HtmlHydrate } from "@effect/ui/html";
import type { BrowserHost, Html } from "@effect/ui/html";
import { Effect, Layer, Schema } from "effect";
import type { Cause } from "effect";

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
> =>
  Layer.unwrap(
    Effect.gen(function* page() {
      const stateText = yield* Effect.fromNullishOr(document.querySelector(STATE));
      const container = yield* Effect.fromNullishOr(document.querySelector(CONTAINER));
      const state = yield* decodeState(stateText.textContent);
      return HtmlHydrate.hydrate(app, props, container, state);
    }),
  );
