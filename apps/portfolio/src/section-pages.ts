import { page, verbatim } from "@masseater.dev/plover";
import type { PageMap } from "@masseater.dev/plover";
import { Option } from "effect";

import { sectionMeta, site } from "#/config/index.ts";
import type { AppRoute } from "#/config/index.ts";
import { HomePage } from "#/home/index.ts";
import { ProjectsPage } from "#/projects/index.ts";
import { SeikinIndexPage, seikinIndexSummary } from "#/seikin-index/index.ts";
import { TechniquePage, techniqueSummary } from "#/seikin-technique/index.ts";
import { techniqueOf } from "#/technique/index.ts";

import { notFoundHead } from "./site-options.ts";

/**
 * @hime5 portfolio.section-pages.section-pages
 * @stability experimental
 */
export const sectionPages: Pick<
  PageMap<typeof AppRoute>,
  "Home" | "Projects" | "SeikinIndex" | "SeikinTechnique"
> = {
  Home: page(HomePage, {
    head: () => ({ title: verbatim(site.name), description: verbatim(site.description) }),
  }),
  Projects: page(ProjectsPage, {
    props: ({ search }) => ({ tag: search.tag }),
    head: () => ({
      title: verbatim(sectionMeta.projects.title),
      description: verbatim(sectionMeta.projects.description),
    }),
  }),
  SeikinIndex: page(SeikinIndexPage, { head: seikinIndexSummary }),
  SeikinTechnique: page(TechniquePage, {
    props: ({ params }) => ({ slug: params.slug }),
    key: ({ params }) => params.slug,
    found: ({ params }) => Option.isSome(techniqueOf(params.slug)),
    head: ({ params }) =>
      Option.match(techniqueOf(params.slug), {
        onNone: notFoundHead,
        onSome: techniqueSummary,
      }),
    prefetch: false,
  }),
};
