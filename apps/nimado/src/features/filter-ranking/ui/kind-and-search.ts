import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";

import { KIND_LABELS, TEXT } from "#/entities/ranking/index.ts";
import type { RankingSearch } from "#/entities/ranking/index.ts";
import type { SearchChangeValue } from "#/features/filter-ranking/model/search-change.ts";
import { ChoiceGroup } from "#/shared/ui/index.ts";

/** @stability experimental */
export const KindAndSearch = <Msg>({
  html,
  search,
  onPick,
}: Readonly<{
  html: Html.H<Msg>;
  search: RankingSearch;
  onPick: (change: SearchChangeValue) => Msg;
}>): HtmlElement<Msg, "div"> => {
  const field = html.input
    .attrs({ type: "search", placeholder: TEXT.search, "aria-label": TEXT.search })
    .class("bg-background min-w-48 flex-1 rounded-md border px-3 py-1 text-sm")
    .value(search.query)
    .on("input", ({ value }) => onPick({ query: value }));
  return html.div.class("flex flex-wrap items-center gap-3").children(
    ChoiceGroup({
      html,
      label: TEXT.kind,
      labels: KIND_LABELS,
      value: search.kind,
      onChoose: (kind) => onPick({ kind }),
    }),
    field,
  );
};
