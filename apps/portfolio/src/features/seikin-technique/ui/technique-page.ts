import { settled } from "@masseater.dev/plover";
import { Option, Schema } from "effect";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";

import { LoadSource } from "#/features/seikin-technique/api/load-source.ts";
import { techniqueOf } from "#/shared/technique/index.ts";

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
        return html.article
          .class("flex w-full max-w-5xl flex-col gap-10")
          .children(
            TechniqueHeader({ html, name: technique.name }),
            html.div
              .class("grid gap-10 lg:grid-cols-2")
              .children(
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
export const TechniquePage = TechniquePageNoDeps.pipe(Component.provide(LoadSource.layer));
