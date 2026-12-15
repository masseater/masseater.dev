import { Cluster, Input } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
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
  const field = Input(html, {
    label: messages.text("search"),
    kind: "search",
    autocomplete: "off",
    value: search.query,
    placeholder: messages.text("search"),
    onUpdate: (query) => onPick({ query }),
  });
  return Cluster(html.div, { gap: "md" }).children(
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
