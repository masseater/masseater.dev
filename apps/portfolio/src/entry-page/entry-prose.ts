import { Prose } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Option } from "effect";
import type { Html } from "effect/ui/html";

import { entryBody, findLoadedBody } from "#/entry/index.ts";
import type { Entry } from "#/entry/index.ts";

/** @stability experimental */
export const EntryProse = <Msg>({
  html,
  entry,
}: Readonly<{ html: Html.H<Msg>; entry: Entry }>): HtmlElement<Msg, "div"> =>
  Prose(html.div)
    .attr("translate", "no")
    .children(
      Option.match(findLoadedBody(entry), {
        onNone: () => [],
        onSome: (body) => entryBody({ html, body }),
      }),
    );
