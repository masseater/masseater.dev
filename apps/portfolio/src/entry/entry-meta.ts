import { Cluster, Morph, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Option, String as Str, pipe } from "effect";
import type { Html } from "effect/ui/html";

import type { Entry } from "#/entry/entry.ts";
import { TagList } from "#/ui/index.ts";

import { entryMetaTransition } from "./entry-transition.ts";

/** @hime5 portfolio.entry-meta.status-label */
const STATUS_LABEL = {
  draft: Option.some({ label: "下書き", tone: Option.some("destructive" as const) }),
  idea: Option.some({ label: "アイデア", tone: Option.none() }),
  published: Option.none(),
} as const satisfies Record<
  Entry["status"],
  Option.Option<Readonly<{ label: string; tone: Option.Option<"destructive"> }>>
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
    Option.map(({ label, tone }) =>
      Text(html.span, { tone: Option.getOrUndefined(tone) }).children(label),
    ),
    Option.getOrNull,
  );
  return Morph(
    Text(Cluster(html.div, { gap: "md" }), { size: "xs", quiet: true, caps: true }),
    entryMetaTransition(entry),
    "text",
  ).children(date, status, TagList({ html, tags: entry.tags }));
};
