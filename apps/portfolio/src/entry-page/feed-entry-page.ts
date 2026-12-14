import { verbatim } from "@masseater.dev/plover";
import { Cluster, Heading, Link, Page, Surface, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { sectionPath } from "#/config/index.ts";
import { categoryMeta } from "#/entry/index.ts";
import type { Entry } from "#/entry/index.ts";
import { messages } from "#/messages.ts";

import { EntryProse } from "./entry-prose.ts";

/** @stability experimental */
export const FeedEntryPage = <Msg>({
  html,
  entry,
  star,
}: Readonly<{ html: Html.H<Msg>; entry: Entry; star: View.Content<Msg> }>): HtmlElement<
  Msg,
  "article"
> => {
  const { title } = categoryMeta[entry.category];
  const bar = Cluster(Surface(html.div, { padding: "sm" }), { justify: "between", gap: "md" });
  const header = Text(bar, { size: "xs", caps: true }).children(
    html.span.children(messages.text("feedHeader", { title })),
    html.time.attr("datetime", entry.date).children(entry.date),
  );
  const back = Link(html, { href: sectionPath(entry.category), quiet: true }).children(
    messages.text("backTo", { title }),
  );
  const footer = Text(Cluster(html.footer, { justify: "between", gap: "md" }), {
    size: "xs",
    quiet: true,
    caps: true,
  }).children(back, star);
  return Page(html.article, { width: "sm", gap: "xl" }).children(
    header,
    Heading(html, { level: 1, size: "xl" }).children(verbatim(entry.title)),
    EntryProse({ html, entry }),
    footer,
  );
};
