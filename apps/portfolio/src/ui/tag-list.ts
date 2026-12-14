import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/messages.ts";

/** @stability experimental */
export const TagList = <Msg>({
  html,
  tags,
}: Readonly<{ html: Html.H<Msg>; tags: readonly string[] }>): HtmlElement<Msg, "ul"> =>
  html.ul
    .class("flex max-w-full min-w-0 flex-wrap gap-1.5")
    .attrs({ "aria-label": messages.text("tags"), role: "list" })
    .children(
      pipe(
        tags,
        Arr.map((tag) =>
          html.li
            .key(tag)
            .class("ring-foreground/10 max-w-full truncate rounded-full px-2 py-0.5 ring-1")
            .attr("title", tag)
            .children(verbatim(tag)),
        ),
      ),
    );
