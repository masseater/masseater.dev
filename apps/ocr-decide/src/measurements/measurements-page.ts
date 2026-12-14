import { shown } from "@masseater.dev/plover";
import { Schema } from "effect";
import type { View } from "effect/ui";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";

import { AppRoute } from "#/config/index.ts";
import { GetSummary, getSummaryLayer } from "#/measurements/get-summary.ts";
import { SummaryTables } from "#/measurements/summary-tables.ts";
import { messages } from "#/messages.ts";
import { PageLink } from "#/ui/index.ts";

/** @stability experimental */
export const MeasurementsPageNoDeps = Html.component({
  name: "MeasurementsPage",
  model: Schema.Struct({}),
  message: Schema.Never,
  queries: { summary: { query: GetSummary, args: () => ({}) } },
}).make({
  init: () => ({}),
  update: (step) => step.model,
  view: (html) => {
    const tables = shown(html.queries.summary, {
      loading: () => [],
      failed: (): View.Children<never, never> => [
        html.p.children(messages.text("measurementsFailed")),
      ],
      ready: (summary) => SummaryTables({ html, summary }),
    });
    return html.main
      .class("vt-match mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-12 md:px-8")
      .children(
        html.h1.class("text-2xl font-bold").children(messages.text("measurementsTitle")),
        tables,
        PageLink({ html, route: AppRoute.Extract() }).children(messages.text("measurementsDemo")),
      );
  },
});

/** @stability experimental */
export const MeasurementsPage = MeasurementsPageNoDeps.pipe(Component.provide(getSummaryLayer));
