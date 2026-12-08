import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { SongDetail } from "@masseater.dev/nimado";
import { Array as Arr, pipe } from "effect";
import type { Option } from "effect";
import type { Html } from "effect/ui/html";

import { SongRows } from "#/shared/expand-song/index.ts";
import type { Ranked, RankingSearch } from "#/shared/ranking/index.ts";

import { Pager } from "./pager.ts";
import { RankingHead } from "./ranking-head.ts";

/** @hime5 nimado.ranking-list.page-size */
const PAGE_SIZE = 100;

/** @hime5 nimado.ranking-list.first-page */
const FIRST_PAGE = 1;

/** @hime5 nimado.ranking-list.first-rank */
const FIRST_RANK = 1;

/** @stability experimental */
export type SongRowsOf<Msg> = Readonly<{
  isOpen: (id: number) => boolean;
  songOf: (id: number) => Option.Option<typeof SongDetail.Type>;
  onToggle: (id: number) => Msg;
}>;

/** @stability experimental */
export const RankingList = <Msg>({
  html,
  search,
  entries,
  youtube,
  rows,
}: Readonly<{
  html: Html.H<Msg>;
  search: RankingSearch;
  entries: readonly Ranked[];
  youtube: boolean;
  rows: SongRowsOf<Msg>;
}>): readonly (HtmlElement<Msg, "table"> | HtmlElement<Msg, "nav">)[] => {
  const pages = Math.max(FIRST_PAGE, Math.ceil(entries.length / PAGE_SIZE));
  const page = Math.min(search.page, pages);
  const offset = (page - FIRST_PAGE) * PAGE_SIZE;
  const body = pipe(
    entries,
    Arr.drop(offset),
    Arr.take(PAGE_SIZE),
    Arr.flatMap((entry, index) =>
      SongRows({
        html,
        entry,
        rank: offset + index + FIRST_RANK,
        youtube,
        open: rows.isOpen(entry.id),
        song: rows.songOf(entry.id),
        onToggle: rows.onToggle(entry.id),
      }),
    ),
  );
  return [
    html.table
      .class("w-full border-collapse text-sm")
      .children(RankingHead({ html, youtube }), html.tbody.children(body)),
    Pager({ html, search, page, pages }),
  ];
};
