import { verbatim } from "@masseater.dev/plover";
import { Badge, Cluster } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/messages.ts";

/** @stability experimental */
export const TagList = <Msg>({
  html,
  tags,
}: Readonly<{ html: Html.H<Msg>; tags: readonly string[] }>): HtmlElement<Msg, "ul"> =>
  Cluster(html.ul, { gap: "xs" })
    .attr("aria-label", messages.text("tags"))
    .children(
      pipe(
        tags,
        Arr.map((tag) =>
          Badge(html.li.key(tag), { outline: true }).attr("title", tag).children(verbatim(tag)),
        ),
      ),
    );
