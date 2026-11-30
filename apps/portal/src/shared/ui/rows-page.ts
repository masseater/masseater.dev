import type { Component, Query } from "@effect/ui";
import { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Schema } from "effect";

import type { AppRouteValue } from "#/shared/routes/index.ts";

import { Loaded } from "./loaded.ts";
import { RowList } from "./row-list.ts";
import { Section } from "./section.ts";

/** @stability experimental */
export type NoArgs = Readonly<Record<string, never>>;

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
  title: string;
  query: Query.Query<NoArgs, Value, Failure>;
  rows: (html: Html.H<never>, value: Value) => readonly HtmlElement<never, "li">[];
}>): Component.Mountable<Readonly<{ route: Route }>, never> =>
  Html.component({
    name,
    props: Schema.Struct({ route }),
    model: Schema.Struct({}),
    message: Schema.Never,
    queries: { rows: { query, args: (): NoArgs => ({}) } },
  }).make({
    init: () => ({}),
    update: (step) => step.model,
    view: (html) =>
      Section({
        html,
        title,
        children: [
          Loaded({
            html,
            result: html.queries.rows,
            onSuccess: (value) => RowList({ html, label: title }).children(rows(html, value)),
          }),
        ],
      }),
  });
