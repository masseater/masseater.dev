import { verbatim } from "@masseater.dev/plover";
import type { PageHead as PloverHead } from "@masseater.dev/plover";
import { Array as Arr, Option, pipe } from "effect";

import { messages } from "#/messages.ts";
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
export const techniqueSummary = (technique: Technique): PloverHead => ({
  title: messages.text("techniqueTitle", { name: technique.name }),
  description: verbatim(descriptionOf(technique)),
});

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
