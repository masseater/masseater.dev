import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import { Array as Arr, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";

const Tag = <Msg>({
  html,
  tag,
}: Readonly<{ html: Html.H<Msg>; tag: string }>): HtmlElement<Msg, "li"> =>
  html.li
    .key(tag)
    .class(
      "bg-muted text-secondary-foreground max-w-full truncate rounded-full border px-2 text-xs leading-6",
    )
    .attr("title", tag)
    .attr("translate", "no")
    .children(verbatim(tag));

const tagsOf = <Msg>({
  html,
  tags,
}: Readonly<{ html: Html.H<Msg>; tags: readonly string[] }>): readonly HtmlElement<Msg, "li">[] =>
  pipe(
    tags,
    Arr.map((tag) => Tag({ html, tag })),
  );

/** @stability experimental */
export const TagList = <Msg>({
  html,
  tags,
}: Readonly<{ html: Html.H<Msg>; tags: readonly string[] }>): HtmlElement<Msg, "ul"> | null =>
  pipe(
    Option.liftPredicate(tags, Arr.isReadonlyArrayNonEmpty),
    Option.map((some) =>
      html.ul
        .class("flex max-w-full min-w-0 flex-wrap gap-1")
        .attrs({ "aria-label": messages.text("tags"), role: "list" })
        .children(tagsOf({ html, tags: some })),
    ),
    Option.getOrNull,
  );
