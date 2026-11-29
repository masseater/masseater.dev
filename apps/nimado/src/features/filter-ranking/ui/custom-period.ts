import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Order } from "effect";

import { TEXT, customRange } from "#/entities/ranking/index.ts";
import type { RankingSearch } from "#/entities/ranking/index.ts";
import type { SearchChangeValue } from "#/features/filter-ranking/model/search-change.ts";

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
  return html.div.class("flex flex-wrap gap-3").children(
    DateSelect({
      html,
      label: TEXT.from,
      dates: sorted,
      value: start,
      onChoose: (from) => onPick({ from }),
    }),
    DateSelect({
      html,
      label: TEXT.to,
      dates: sorted,
      value: end,
      onChoose: (to) => onPick({ to }),
    }),
  );
};
