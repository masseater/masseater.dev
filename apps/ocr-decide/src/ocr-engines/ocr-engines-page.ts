import { shown, verbatim } from "@masseater.dev/plover";
import { Heading, Page, Text } from "@masseater.dev/plover/ui";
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
      failed: (): View.Children<never, never> => [
        Text(html.p).children(messages.text("enginesFailed")),
      ],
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
    return Page(html.main, { width: "lg", gap: "xl" }).children(
      Heading(html, { level: 1, size: "lg" }).children(messages.text("enginesTitle")),
      Text(html.p, { size: "sm" }).children(messages.text("enginesLead")),
      sections,
      PageLink({ html, route: AppRoute.Extract() }).children(messages.text("enginesBack")),
    );
  },
});

/** @stability experimental */
export const OcrEnginesPage = OcrEnginesPageNoDeps.pipe(Component.provide(getJaBenchLayer));
