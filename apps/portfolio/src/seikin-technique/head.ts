import { Array as Arr, Option, pipe } from "effect";

import { defaultImage, pageTitle, seo } from "#/seo.ts";
import type { PageHead } from "#/seo.ts";
import { techniquePath } from "#/technique/index.ts";
import type { Technique } from "#/technique/index.ts";

const descriptionOf = (technique: Technique): string =>
  pipe(
    Arr.headNonEmpty(technique.origins).summary,
    Arr.head,
    Option.getOrElse(() => technique.name),
  );

/** @stability experimental */
export const techniqueSummary = (
  technique: Technique,
): Readonly<{
  title: string;
  description: string;
}> => ({ title: `${technique.name}をセイキンダンスで`, description: descriptionOf(technique) });

/** @stability experimental */
export const techniqueHead = (technique: Technique): PageHead =>
  seo({
    title: pageTitle(techniqueSummary(technique).title),
    description: descriptionOf(technique),
    path: techniquePath(technique.slug),
    type: "article",
    image: defaultImage,
    extra: [],
    structuredData: [],
  });
