import { page } from "@masseater.dev/plover";
import type { PageMap } from "@masseater.dev/plover";
import { Option } from "effect";

import { techniqueOf } from "#/entities/technique/index.ts";
import { HomePage } from "#/pages/home/index.ts";
import { ProjectsPage } from "#/pages/projects/index.ts";
import { SeikinIndexPage, seikinIndexSummary } from "#/pages/seikin-index/index.ts";
import { TechniquePage, techniqueSummary } from "#/pages/seikin-technique/index.ts";
import { sectionMeta, site } from "#/shared/config/index.ts";
import type { AppRoute } from "#/shared/config/index.ts";

import { NOT_FOUND_HEAD } from "./site-options.ts";

/** @stability experimental */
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
