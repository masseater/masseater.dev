import { shown, verbatim } from "@masseater.dev/plover";
import { Array as Arr, Schema, pipe } from "effect";
import type { View } from "effect/ui";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";

import { AppRoute } from "#/config/index.ts";
import { messages } from "#/messages.ts";
import { GetJaBench, getJaBenchLayer } from "#/ocr-engines/get-ja-bench.ts";
import { tablesOf } from "#/ocr-engines/tables.ts";
import { PageLink, ValueTable } from "#/ui/index.ts";

/** @stability experimental */
export const OcrEnginesPageNoDeps = Html.component({
  name: "OcrEnginesPage",
  model: Schema.Struct({}),
  message: Schema.Never,
  queries: { jaBench: { query: GetJaBench, args: () => ({}) } },
}).make({
  init: () => ({}),
  update: (step) => step.model,
  view: (html) => {
    const sections = shown(html.queries.jaBench, {
      loading: () => [],
      failed: (): View.Children<never, never> => [html.p.children(messages.text("enginesFailed"))],
      ready: (summary) =>
        pipe(
          tablesOf(summary),
          Arr.map(({ id, title, columns }) =>
            ValueTable({
              html,
              id,
              title,
              corner: messages.text("enginesEngine"),
              rows: summary.runs,
              columns,
              rowKey: ({ engine }) => engine,
              rowLabel: ({ label }) => verbatim(label),
            }),
          ),
        ),
    });
    return html.main
      .class("vt-match mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-12 md:px-8")
      .children(
        html.h1.class("text-2xl font-bold").children(messages.text("enginesTitle")),
        html.p.class("text-sm leading-relaxed").children(messages.text("enginesLead")),
        sections,
        PageLink({ html, route: AppRoute.Extract() }).children(messages.text("enginesBack")),
      );
  },
});

/** @stability experimental */
export const OcrEnginesPage = OcrEnginesPageNoDeps.pipe(Component.provide(getJaBenchLayer));
