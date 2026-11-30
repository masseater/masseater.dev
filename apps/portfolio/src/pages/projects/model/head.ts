import { sectionMeta, sectionPath } from "#/shared/config/index.ts";
import { defaultImage, pageTitle, seo } from "#/shared/lib/index.ts";
import type { PageHead } from "#/shared/lib/index.ts";

/** @stability experimental */
export const projectsHead: PageHead = seo({
  title: pageTitle(sectionMeta.projects.title),
  description: sectionMeta.projects.description,
  path: sectionPath("projects"),
  type: "website",
  image: defaultImage,
  extra: [],
  structuredData: [],
});
