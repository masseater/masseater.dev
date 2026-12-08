import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Option, String as Str, pipe } from "effect";
import type { Html } from "effect/ui/html";

import type { Entry } from "#/shared/entry/model/entry.ts";
import { TagList } from "#/shared/ui/index.ts";

import { entryMetaTransition } from "./entry-transition.ts";

/** @hime5 portfolio.entry-meta.status-label */
const STATUS_LABEL = {
  draft: Option.some({ label: "下書き", className: "text-destructive" }),
  idea: Option.some({ label: "アイデア", className: "" }),
  published: Option.none(),
} as const satisfies Record<
  Entry["status"],
  Option.Option<Readonly<{ label: string; className: string }>>
>;

/** @stability experimental */
export const EntryMeta = <Msg>({
  html,
  entry,
}: Readonly<{ html: Html.H<Msg>; entry: Entry }>): HtmlElement<Msg, "div"> => {
  const date = pipe(
    Option.liftPredicate(entry.date, Str.isNonEmpty),
    Option.map((value) => html.time.attr("datetime", value).children(value)),
    Option.getOrNull,
  );
  const status = pipe(
    STATUS_LABEL[entry.status],
    Option.map(({ label, className }) => html.span.class(className).children(label)),
    Option.getOrNull,
  );
  return html.div
    .class(
      "vt-entry text-foreground/70 font-display flex max-w-full min-w-0 flex-wrap items-center gap-x-4 gap-y-2 self-start text-xs tracking-widest uppercase",
    )
    .style({ viewTransitionName: entryMetaTransition(entry) })
    .children(date, status, TagList({ html, tags: entry.tags }));
};
