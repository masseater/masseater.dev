import { page } from "@masseater.dev/plover";
import type { PageMap } from "@masseater.dev/plover";
import { Option } from "effect";

import { HomePage } from "#/features/home/index.ts";
import { ProjectsPage } from "#/features/projects/index.ts";
import { SeikinIndexPage, seikinIndexSummary } from "#/features/seikin-index/index.ts";
import { TechniquePage, techniqueSummary } from "#/features/seikin-technique/index.ts";
import { sectionMeta, site } from "#/shared/config/index.ts";
import type { AppRoute } from "#/shared/config/index.ts";
import { techniqueOf } from "#/shared/technique/index.ts";

import { NOT_FOUND_HEAD } from "./site-options.ts";

/** @hime5 portfolio.section-pages.section-pages @stability experimental */
export const sectionPages: Pick<
  PageMap<typeof AppRoute>,
  "Home" | "Projects" | "SeikinIndex" | "SeikinTechnique"
> = {
  Home: page(HomePage, { head: () => ({ title: site.name, description: site.description }) }),
  Projects: page(ProjectsPage, {
    props: ({ search }) => ({ tag: search.tag }),
    head: () => sectionMeta.projects,
  }),
  SeikinIndex: page(SeikinIndexPage, { head: () => seikinIndexSummary }),
  SeikinTechnique: page(TechniquePage, {
    props: ({ params }) => ({ slug: params.slug }),
    key: ({ params }) => params.slug,
    found: ({ params }) => Option.isSome(techniqueOf(params.slug)),
    head: ({ params }) =>
      Option.match(techniqueOf(params.slug), {
        onNone: () => NOT_FOUND_HEAD,
        onSome: techniqueSummary,
      }),
    prefetch: false,
  }),
};
