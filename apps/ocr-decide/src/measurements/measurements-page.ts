import { shown } from "@masseater.dev/plover";
import { Heading, Page, Text } from "@masseater.dev/plover/ui";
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
        Text(html.p).children(messages.text("measurementsFailed")),
      ],
      ready: (summary) => SummaryTables({ html, summary }),
    });
    return Page(html.main, { width: "md", gap: "xl" }).children(
      Heading(html, { level: 1, size: "lg" }).children(messages.text("measurementsTitle")),
      tables,
      PageLink({ html, route: AppRoute.Extract() }).children(messages.text("measurementsDemo")),
    );
  },
});

/** @stability experimental */
export const MeasurementsPage = MeasurementsPageNoDeps.pipe(Component.provide(getSummaryLayer));
