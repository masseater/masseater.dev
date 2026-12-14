import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Option } from "effect";
import type { Html } from "effect/ui/html";

import { entryBody, findLoadedBody } from "#/entry/index.ts";
import type { Entry } from "#/entry/index.ts";

/** @hime5 portfolio.entry-prose.prose-class */
const PROSE_CLASS =
  "prose prose-zinc prose-headings:font-display prose-headings:font-normal prose-headings:tracking-tight prose-headings:scroll-mt-8 prose-a:font-normal prose-a:underline-offset-4 prose-a:decoration-foreground/30 hover:prose-a:decoration-foreground prose-a:transition-colors prose-code:rounded-md prose-code:bg-foreground/5 prose-code:px-1.5 prose-code:py-0.5 prose-code:font-normal prose-code:before:content-none prose-code:after:content-none prose-pre:rounded-2xl max-w-none leading-loose *:first:mt-0 *:last:mb-0";

/** @stability experimental */
export const EntryProse = <Msg>({
  html,
  entry,
}: Readonly<{ html: Html.H<Msg>; entry: Entry }>): HtmlElement<Msg, "div"> =>
  html.div
    .class(PROSE_CLASS)
    .attr("translate", "no")
    .children(
      Option.match(findLoadedBody(entry), {
        onNone: () => [],
        onSome: (body) => entryBody({ html, body }),
      }),
    );
