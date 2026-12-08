import { shown } from "@masseater.dev/plover";
import { Schema } from "effect";
import type { View } from "effect/ui";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";

import { GetSummary } from "#/features/measurements/api/get-summary.ts";
import { COPY } from "#/features/measurements/model/copy.ts";
import { SummaryTables } from "#/features/measurements/ui/summary-tables.ts";
import { AppRoute } from "#/shared/config/index.ts";
import { PageLink } from "#/shared/ui/page-link.ts";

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
      failed: (): View.Children<never, never> => [html.p.children(COPY.failed)],
      ready: (summary) => SummaryTables({ html, summary }),
    });
    return html.main
      .class("vt-match mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-12 md:px-8")
      .children(
        html.h1.class("text-2xl font-bold").children(COPY.title),
        tables,
        PageLink({ html, route: AppRoute.Extract() }).children(COPY.demo),
      );
  },
});

/** @stability experimental */
export const MeasurementsPage = MeasurementsPageNoDeps.pipe(Component.provide(GetSummary.layer));
