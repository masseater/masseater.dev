import type { LocalizedText } from "@masseater.dev/plover";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Schema } from "effect";
import type { Component, Query } from "effect/ui";
import { Html } from "effect/ui/html";

import type { AppRouteValue } from "#/routes/index.ts";

import { Loaded } from "./loaded.ts";
import { RowList } from "./row-list.ts";
import { Section } from "./section.ts";

/**
 * @hime5 portal.ui.rows-page.no-args
 * @stability experimental
 */
export type NoArgs = Readonly<Record<string, never>>;

/** @hime5 portal.ui.rows-page.no-model */
const NoModel = Schema.Struct({});

/** @stability experimental */
export type RowsPage<Route, Value, Failure> = Component.Component<
  string,
  Readonly<{ route: Route }>,
  typeof NoModel.Type,
  never,
  never,
  never,
  Html.Elements,
  Readonly<{ rows: Component.QueryOne<Query.Query<NoArgs, Value, Failure>> }>
>;

/** @stability experimental */
export const rowsPage = <Route extends AppRouteValue, Value, Failure>({
  name,
  route,
  title,
  query,
  rows,
}: Readonly<{
  name: string;
  route: Schema.Codec<Route>;
  title: () => LocalizedText;
  query: Query.Query<NoArgs, Value, Failure>;
  rows: (html: Html.H<never>, value: Value) => readonly HtmlElement<never, "li">[];
}>): RowsPage<Route, Value, Failure> =>
  Html.component({
    name,
    props: Schema.Struct({ route }),
    model: NoModel,
    message: Schema.Never,
    queries: { rows: { query, args: (): NoArgs => ({}) } },
  }).make({
    init: () => ({}),
    update: (step) => step.model,
    view: (html) =>
      Section({
        html,
        title: title(),
        children: [
          Loaded({
            html,
            result: html.queries.rows,
            onSuccess: (value) => RowList({ html, label: title() }).children(rows(html, value)),
          }),
        ],
      }),
  });
