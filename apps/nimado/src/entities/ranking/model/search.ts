import type { RankingSearch } from "#/shared/config/index.ts";

export type SortValue = RankingSearch["sort"];
export type PeriodValue = RankingSearch["period"];
export type KindValue = RankingSearch["kind"];

const NICO_SORT: SortValue = "nico";

export const usableSearch = ({
  search,
  youtube,
}: Readonly<{ search: RankingSearch; youtube: boolean }>): RankingSearch => {
  if (youtube) {
    return search;
  }
  return { ...search, sort: NICO_SORT };
};
