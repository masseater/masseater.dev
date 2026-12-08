import { Icon, Input } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { buttonVariants } from "@r_masseater/react-ui/button-variants";
import { Array as Arr, Option, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { makeToggleGroup } from "effect/ui/kit";
import { Search } from "lucide";

import { summary } from "#/shared/benchmark/index.ts";
import { Scope, TOP_COUNT } from "#/shared/filter-models/model/view.ts";
import type { ModelView, ScopeValue } from "#/shared/filter-models/model/view.ts";

/** @hime5 decision-bench.model-filter.total */
const TOTAL = summary.models.length;

/** @hime5 decision-bench.model-filter.placeholder */
const PLACEHOLDER = "モデル名で絞り込む";

const ScopeToggle = makeToggleGroup({ value: Scope });

/** @hime5 decision-bench.model-filter.scopes */
const SCOPES = [
  { value: "top", text: `上位 ${TOP_COUNT}` },
  { value: "all", text: `すべて（${TOTAL}）` },
] as const;

/** @hime5 decision-bench.model-filter.items */
const ITEMS = pipe(
  SCOPES,
  Arr.map(({ value }) => ({ value })),
);

/** @hime5 decision-bench.model-filter.item-class */
const ITEM_CLASS =
  "rounded-none border-l-0 shadow-none first:rounded-l-md first:border-l last:rounded-r-md focus-visible:z-10 aria-pressed:bg-accent aria-pressed:text-accent-foreground";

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
            .attr("aria-label", "表示するモデル"),
        )
        .children(
          pipe(
            SCOPES,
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
}: Readonly<{ html: Html.H<Msg>; controls: FilterControls<Msg> }>): HtmlElement<Msg, "search"> =>
  html.search
    .class("bg-background sticky top-0 z-10 flex flex-wrap items-center gap-3 py-2")
    .attr("aria-label", "モデルの絞り込み")
    .children(
      html.div.class("text-muted-foreground flex w-56 items-center gap-2").children(
        Icon({ html, node: Search }),
        Input({
          html,
          props: { value: controls.query },
          onUpdate: ({ value }) => controls.onQuery(value),
        }).attrs({ type: "search", "aria-label": PLACEHOLDER, placeholder: PLACEHOLDER }),
      ),
      scopeToggle({ html, controls }),
    );
