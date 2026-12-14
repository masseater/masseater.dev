import { Stack } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

import type { SearchChangeValue } from "#/filter-ranking/search-change.ts";
import { messages } from "#/messages.ts";
import { periodLabels, sortLabels } from "#/ranking/index.ts";
import type { RankingSearch } from "#/ranking/index.ts";
import { ChoiceGroup } from "#/ui/index.ts";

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
  Stack(html.div, { gap: "md" }).children(
    youtube &&
      ChoiceGroup({
        html,
        label: messages.text("sort"),
        labels: sortLabels(),
        value: search.sort,
        onChoose: (sort) => onPick({ sort }),
      }),
    ChoiceGroup({
      html,
      label: messages.text("period"),
      labels: periodLabels(),
      value: search.period,
      onChoose: (period) => onPick({ period }),
    }),
    search.period === "custom" && CustomPeriod({ html, dates, search, onPick }),
    KindAndSearch({ html, search, onPick }),
  );
