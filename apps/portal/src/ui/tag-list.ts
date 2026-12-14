import { verbatim } from "@masseater.dev/plover";
import { Badge, Cluster } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";

const Tag = <Msg>({
  html,
  tag,
}: Readonly<{ html: Html.H<Msg>; tag: string }>): HtmlElement<Msg, "li"> =>
  Badge(html.li.key(tag)).attr("title", tag).attr("translate", "no").children(verbatim(tag));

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
      Cluster(html.ul, { gap: "xs" })
        .attrs({ "aria-label": messages.text("tags"), role: "list" })
        .children(tagsOf({ html, tags: some })),
    ),
    Option.getOrNull,
  );
