import { Icon, Input } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { buttonVariants } from "@r_masseater/react-ui/button-variants";
import { Array as Arr, Option, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { makeToggleGroup } from "effect/ui/kit";
import { Search } from "lucide";

import { messages } from "#/config/index.ts";
import { Scope, scopes } from "#/filter-models/view.ts";
import type { ModelView, ScopeValue } from "#/filter-models/view.ts";

const ScopeToggle = makeToggleGroup({ value: Scope });

/** @hime5 decision-bench.model-filter.items */
const ITEMS = [{ value: Scope.enums.top }, { value: Scope.enums.all }] as const;

/** @hime5 decision-bench.model-filter.item-class */
const ITEM_CLASS =
  "rounded-none border-s-0 shadow-none first:rounded-s-md first:border-s last:rounded-e-md focus-visible:z-10 aria-pressed:bg-accent aria-pressed:text-accent-foreground";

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
      group
        .root(
          html.div
            .class("flex w-fit items-center rounded-md shadow-xs")
            .attr("aria-label", messages.text("shownModels")),
        )
        .children(
          pipe(
            scopes(),
            Arr.map(({ value, text }) => {
              const element = html.button
                .key(value)
                .class(buttonVariants({ variant: "outline" }), ITEM_CLASS);
              return group.item({ element, value }).children(text);
            }),
          ),
        ),
  });

/** @stability experimental */
export const ModelFilter = <Msg>({
  html,
  controls,
}: Readonly<{ html: Html.H<Msg>; controls: FilterControls<Msg> }>): HtmlElement<Msg, "search"> => {
  const placeholder = messages.text("filterPlaceholder");
  return html.search
    .class("bg-background sticky top-0 z-10 flex flex-wrap items-center gap-3 py-2")
    .attr("aria-label", messages.text("modelFilter"))
    .children(
      html.div.class("text-muted-foreground flex w-56 items-center gap-2").children(
        Icon({ html, node: Search }),
        Input({
          html,
          props: { value: controls.query },
          onUpdate: ({ value }) => controls.onQuery(value),
        }).attrs({ type: "search", "aria-label": placeholder, placeholder }),
      ),
      scopeToggle({ html, controls }),
    );
};
