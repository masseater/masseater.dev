import {
  Cluster,
  Icon,
  Input,
  Sticky,
  Surface,
  Text,
  makeToggleGroup,
} from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, Option, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { Search } from "lucide";

import { messages } from "#/config/index.ts";
import { Scope, scopes } from "#/filter-models/view.ts";
import type { ModelView, ScopeValue } from "#/filter-models/view.ts";

const ScopeToggle = makeToggleGroup({ value: Scope });

/** @hime5 decision-bench.model-filter.items */
const ITEMS = [{ value: Scope.enums.top }, { value: Scope.enums.all }] as const;

export type FilterControls<Msg> = ModelView &
  Readonly<{ onQuery: (query: string) => Msg; onScope: (scope: ScopeValue) => Msg }>;

const scopeToggle = <Msg>({
  html,
  controls,
}: Readonly<{ html: Html.H<Msg>; controls: FilterControls<Msg> }>): View.Child<Msg> =>
  ScopeToggle(html, {
    props: { value: [controls.scope], items: ITEMS },
    onEmit: ({ value }) =>
      pipe(Arr.head(value), Option.map(controls.onScope), Option.getOrUndefined),
    view: (group) =>
      group.root(html.div.attr("aria-label", messages.text("shownModels"))).children(
        pipe(
          scopes(),
          Arr.map(({ value, text }) =>
            group.item({ element: html.button.key(value), value }).children(text),
          ),
        ),
      ),
  });

/** @stability experimental */
export const ModelFilter = <Msg>({
  html,
  controls,
}: Readonly<{ html: Html.H<Msg>; controls: FilterControls<Msg> }>): HtmlElement<Msg, "search"> => {
  const placeholder = messages.text("filterPlaceholder");
  return Sticky(Surface(html.search, { padding: "sm" }), { offset: "none" })
    .attr("aria-label", messages.text("modelFilter"))
    .children(
      Cluster(html.div, { gap: "md" }).children(
        Text(Cluster(html.div, { gap: "xs", nowrap: true }), { quiet: true }).children(
          Icon(html, { node: Search }),
          Input(html, {
            props: { value: controls.query },
            onUpdate: ({ value }) => controls.onQuery(value),
          }).attrs({ type: "search", "aria-label": placeholder, placeholder }),
        ),
        scopeToggle({ html, controls }),
      ),
    );
};
