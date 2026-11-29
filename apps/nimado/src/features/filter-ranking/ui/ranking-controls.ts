import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";

import { PERIOD_LABELS, SORT_LABELS, TEXT } from "#/entities/ranking/index.ts";
import type { RankingSearch } from "#/entities/ranking/index.ts";
import type { SearchChangeValue } from "#/features/filter-ranking/model/search-change.ts";
import { ChoiceGroup } from "#/shared/ui/index.ts";

import { CustomPeriod } from "./custom-period.ts";
import { KindAndSearch } from "./kind-and-search.ts";

/** @stability experimental */
export const RankingControls = <Msg>({
  html,
  search,
  dates,
  youtube,
  onPick,
}: Readonly<{
  html: Html.H<Msg>;
  search: RankingSearch;
  dates: readonly string[];
  youtube: boolean;
  onPick: (change: SearchChangeValue) => Msg;
}>): HtmlElement<Msg, "div"> =>
  html.div.class("flex flex-col gap-3").children(
    youtube &&
      ChoiceGroup({
        html,
        label: TEXT.sort,
        labels: SORT_LABELS,
        value: search.sort,
        onChoose: (sort) => onPick({ sort }),
      }),
    ChoiceGroup({
      html,
      label: TEXT.period,
      labels: PERIOD_LABELS,
      value: search.period,
      onChoose: (period) => onPick({ period }),
    }),
    search.period === "custom" && CustomPeriod({ html, dates, search, onPick }),
    KindAndSearch({ html, search, onPick }),
  );
