import { Text } from "@masseater.dev/plover/ui";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { RankingControls } from "#/filter-ranking/index.ts";
import { messages } from "#/messages.ts";
import { datesOf, generatedAt, hasYoutube, usableSearch } from "#/ranking/index.ts";
import type { MetaValue, RankingSearch } from "#/ranking/index.ts";

import { rankingData } from "./ranking-data.ts";
import type { RankingQueries } from "./ranking-data.ts";
import { RankingMessage } from "./ranking-message.ts";
import { RankingResults } from "./ranking-results.ts";
import { rankingRows } from "./ranking-rows.ts";

/** @stability experimental */
export const RankingBody = ({
  html,
  meta,
  queries,
  search: requested,
  expanded,
}: Readonly<{
  html: Html.H<typeof RankingMessage.Type>;
  meta: MetaValue;
  queries: RankingQueries;
  search: RankingSearch;
  expanded: readonly number[];
}>): View.Children<typeof RankingMessage.Type, never> => {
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
    Text(html.p, { size: "xs", quiet: true, align: "end" }).children(
      messages.text("asOf", { time: generatedAt(meta.generatedAt) }),
    ),
  ];
};
