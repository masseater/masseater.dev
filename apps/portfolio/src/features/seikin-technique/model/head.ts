import { Array as Arr, Option, pipe } from "effect";

import { defaultImage, pageTitle, seo } from "#/shared/lib/index.ts";
import type { PageHead } from "#/shared/lib/index.ts";
import { techniquePath } from "#/shared/technique/index.ts";
import type { Technique } from "#/shared/technique/index.ts";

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
