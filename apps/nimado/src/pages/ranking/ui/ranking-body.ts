import type { View } from "@effect/ui";
import type { Html } from "@effect/ui/html";

import { TEXT, datesOf, generatedAt, hasYoutube, usableSearch } from "#/entities/ranking/index.ts";
import type { MetaValue, RankingSearch } from "#/entities/ranking/index.ts";
import { RankingControls } from "#/features/filter-ranking/index.ts";

import { rankingData } from "./ranking-data.ts";
import type { RankingQueries } from "./ranking-data.ts";
import { RankingMessage } from "./ranking-message.ts";
import { RankingResults } from "./ranking-results.ts";
import { rankingRows } from "./ranking-rows.ts";

type Msg = typeof RankingMessage.Type;

/** @stability experimental */
export const RankingBody = ({
  html,
  meta,
  queries,
  search: requested,
  expanded,
}: Readonly<{
  html: Html.H<Msg>;
  meta: MetaValue;
  queries: RankingQueries;
  search: RankingSearch;
  expanded: readonly number[];
}>): View.Children<Msg, never> => {
  const youtube = hasYoutube(meta);
  const search = usableSearch({ search: requested, youtube });
  return [
    RankingControls({
      html,
      search,
      dates: datesOf(meta),
      youtube,
      onPick: (change) => RankingMessage.Picked({ change }),
    }),
    ...RankingResults({
      html,
      meta,
      search,
      youtube,
      data: rankingData(queries),
      rows: rankingRows({ expanded, shards: queries.shards }),
    }),
    html.p
      .class("text-muted-foreground text-right text-xs")
      .children(`${generatedAt(meta.generatedAt)} ${TEXT.asOf}`),
  ];
};
