import { SortSchema } from "#/config/index.ts";
import type { RankingSearch } from "#/config/index.ts";

export type SortValue = RankingSearch["sort"];
export type PeriodValue = RankingSearch["period"];
export type KindValue = RankingSearch["kind"];

/** @hime5 nimado.search.nico-sort */
const NICO_SORT = SortSchema.enums.nico;

export const usableSearch = ({
  search,
  youtube,
}: Readonly<{ search: RankingSearch; youtube: boolean }>): RankingSearch => {
  if (youtube) {
    return search;
  }
  return { ...search, sort: NICO_SORT };
};
