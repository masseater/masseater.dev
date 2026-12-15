import { settled } from "@masseater.dev/plover";
import { Grid, Page } from "@masseater.dev/plover/ui";
import { Option, Schema } from "effect";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";

import { LoadSource, loadSourceLayer } from "#/seikin-technique/load-source.ts";
import { techniqueOf } from "#/technique/index.ts";

import {
  ExamplesSection,
  OriginList,
  ReproductionSection,
  TechniqueHeader,
  TechniquePager,
} from "./technique-sections.ts";

const TechniquePageNoDeps = Html.component({
  name: "TechniquePage",
  props: Schema.Struct({ slug: Schema.String }),
  model: Schema.Struct({}),
  message: Schema.Never,
  queries: {
    source: { query: LoadSource, args: ({ props }) => props },
  },
}).make({
  init: () => ({}),
  update: (step) => step.model,
  view: (html) =>
    Option.match(techniqueOf(html.props.slug), {
      onNone: () => html.article,
      onSome: (technique) => {
        const source = html.queries.source.pipe(settled, Option.flatten);
        return Page(html.article, { width: "lg", gap: "xl" }).children(
          TechniqueHeader({ html, name: technique.name }),
          Grid(html.div, { columns: 2, gap: "xl" }).children(
            ReproductionSection({ html, technique, source }),
            ExamplesSection({ html, technique }),
          ),
          OriginList({ html, origins: technique.origins }),
          TechniquePager({ html, slug: technique.slug }),
        );
      },
    }),
});

/** @stability experimental */
export const TechniquePage = TechniquePageNoDeps.pipe(Component.provide(loadSourceLayer));
