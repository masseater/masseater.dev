import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { Html } from "effect/ui/html";

import type { SearchChangeValue } from "#/filter-ranking/search-change.ts";
import { messages } from "#/messages.ts";
import { kindLabels } from "#/ranking/index.ts";
import type { RankingSearch } from "#/ranking/index.ts";
import { ChoiceGroup } from "#/ui/index.ts";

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
    .attrs({
      type: "search",
      placeholder: messages.text("search"),
      "aria-label": messages.text("search"),
    })
    .class("bg-background min-w-48 flex-1 rounded-md border px-3 py-1 text-sm")
    .value(search.query)
    .on("input", ({ value }) => onPick({ query: value }));
  return html.div.class("flex flex-wrap items-center gap-3").children(
    ChoiceGroup({
      html,
      label: messages.text("kind"),
      labels: kindLabels(),
      value: search.kind,
      onChoose: (kind) => onPick({ kind }),
    }),
    field,
  );
};
