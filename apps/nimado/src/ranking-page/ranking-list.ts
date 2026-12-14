import type { SongDetail } from "@masseater.dev/nimado";
import { Table, TableBody } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, pipe } from "effect";
import type { Option } from "effect";
import type { Html } from "effect/ui/html";

import { SongRows } from "#/expand-song/index.ts";
import { messages } from "#/messages.ts";
import type { Ranked, RankingSearch } from "#/ranking/index.ts";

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
}>): readonly (HtmlElement<Msg, "div"> | HtmlElement<Msg, "nav">)[] => {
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
    Table(html, {
      label: messages.text("ranking"),
      children: [RankingHead({ html, youtube }), TableBody(html).children(body)],
    }),
    Pager({ html, search, page, pages }),
  ];
};
