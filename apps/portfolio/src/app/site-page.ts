import type { View } from "@effect/ui";
import type { Html } from "@effect/ui/html";
import { Match, Option } from "effect";

import { CollectionPage } from "#/pages/collection/index.ts";
import { EntryPage } from "#/pages/entry/index.ts";
import { ProjectsPage } from "#/pages/projects/index.ts";
import { SeikinIndexPage } from "#/pages/seikin-index/index.ts";
import { TechniquePage } from "#/pages/seikin-technique/index.ts";
import { NotFound } from "#/widgets/not-found/index.ts";

import type { SitePage } from "./resolve.ts";

/** @stability experimental */
export const sitePage = <Msg>(html: Html.H<Msg>, page: SitePage): View.Content<Msg> =>
  Match.value(page).pipe(
    Match.discriminatorsExhaustive("kind")({
      projects: ({ tag }): View.Content<Msg> => ProjectsPage({ html, tag }),
      seikinIndex: (): View.Content<Msg> => SeikinIndexPage(html),
      seikinTechnique: ({ technique }): View.Content<Msg> =>
        TechniquePage(html, { key: technique.slug, props: { slug: technique.slug } }),
      collection: ({ category, tag }): View.Content<Msg> =>
        CollectionPage(html, {
          key: category,
          props: { category, tag: Option.getOrUndefined(tag) },
        }),
      entry: ({ entry }): View.Content<Msg> =>
        EntryPage(html, {
          key: `${entry.category}/${entry.slug}`,
          props: { category: entry.category, slug: entry.slug },
        }),
      missing: (): View.Content<Msg> => NotFound(html),
    }),
  );
