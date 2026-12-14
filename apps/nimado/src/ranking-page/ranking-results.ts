import type { DayViews, Table } from "@masseater.dev/nimado";
import { shown } from "@masseater.dev/plover";
import { FailedState } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr } from "effect";
import type { AsyncResult } from "effect/reactivity";
import type { Html } from "effect/ui/html";

import type { DataUnavailable } from "#/api/index.ts";
import { messages } from "#/messages.ts";
import { Note, entriesOf } from "#/ranking/index.ts";
import type { MetaValue, RankingSearch } from "#/ranking/index.ts";

import { RankingList } from "./ranking-list.ts";
import type { SongRowsOf } from "./ranking-list.ts";

/**
 * @hime5 nimado.ranking-results.ranking-data
 * @stability experimental
 */
export type RankingData = AsyncResult.AsyncResult<
  Readonly<{ table: typeof Table.Type; days: readonly (typeof DayViews.Type)[] }>,
  DataUnavailable
>;

/** @stability experimental */
export const RankingResults = <Msg>({
  html,
  meta,
  search,
  youtube,
  data,
  rows,
}: Readonly<{
  html: Html.H<Msg>;
  meta: MetaValue;
  search: RankingSearch;
  youtube: boolean;
  data: RankingData;
  rows: SongRowsOf<Msg>;
}>): readonly (HtmlElement<Msg, "div"> | HtmlElement<Msg, "nav">)[] =>
  shown(data, {
    loading: () => [Note({ html, text: messages.text("loading") })],
    failed: () => [FailedState(html, { title: messages.text("failed") })],
    ready: (value) => {
      const result = entriesOf({ meta, search, table: value.table, days: value.days });
      if (result.status === "short") {
        return [Note({ html, text: messages.text("short") })];
      }
      if (Arr.isReadonlyArrayEmpty(result.entries)) {
        return [Note({ html, text: messages.text("empty") })];
      }
      return RankingList({ html, search, entries: result.entries, youtube, rows });
    },
  });
