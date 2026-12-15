import { Cluster } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, Order } from "effect";
import type { Html } from "effect/ui/html";

import type { SearchChangeValue } from "#/filter-ranking/search-change.ts";
import { messages } from "#/messages.ts";
import { customRange } from "#/ranking/index.ts";
import type { RankingSearch } from "#/ranking/index.ts";

import { DateSelect } from "./date-select.ts";

/** @stability experimental */
export const CustomPeriod = <Msg>({
  html,
  dates,
  search,
  onPick,
}: Readonly<{
  html: Html.H<Msg>;
  dates: readonly string[];
  search: RankingSearch;
  onPick: (change: SearchChangeValue) => Msg;
}>): HtmlElement<Msg, "div"> => {
  const sorted = Arr.sort(dates, Order.flip(Order.String));
  const { start, end } = customRange({ search, dates });
  return Cluster(html.div, { gap: "md" }).children(
    DateSelect({
      html,
      id: "nimado-from",
      label: messages.text("from"),
      dates: sorted,
      value: start,
      onChoose: (from) => onPick({ from }),
    }),
    DateSelect({
      html,
      id: "nimado-to",
      label: messages.text("to"),
      dates: sorted,
      value: end,
      onChoose: (to) => onPick({ to }),
    }),
  );
};
