import { Array as Arr, Record as Rec, pipe } from "effect";

import { techniqueList } from "#/technique/index.ts";
import type { Article, Technique } from "#/technique/index.ts";

/**
 * @hime5 portfolio.seikin-index.groups.group
 * @stability experimental
 */
export type Group = Readonly<{ name: string; techniques: readonly Technique[] }>;

/** @stability experimental */
export const groupsOf = (article: Article): readonly Group[] =>
  pipe(
    techniqueList,
    Arr.filter((technique) => Arr.headNonEmpty(technique.origins).article === article),
    Arr.groupBy((technique) => Arr.headNonEmpty(technique.origins).group),
    Rec.toEntries,
    Arr.map(([name, techniques]) => ({ name, techniques })),
  );
