import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import { TOC_ITEM_CLASS } from "@masseater.dev/sloppedia";
import type { Heading } from "@masseater.dev/sloppedia";
import { Array as Arr, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/messages.ts";

const TocItem = <Msg>({
  html,
  heading,
}: Readonly<{ html: Html.H<Msg>; heading: Heading }>): HtmlElement<Msg, "li"> =>
  html.li
    .key(heading.id)
    .class(TOC_ITEM_CLASS[heading.level])
    .children(
      html.a
        .class(
          "text-foreground/60 hover:text-foreground focus-visible:text-foreground transition-colors",
        )
        .attr("href", `#${heading.id}`)
        .children(verbatim(heading.value)),
    );

const tocItems = <Msg>(
  html: Html.H<Msg>,
  items: readonly Heading[],
): readonly HtmlElement<Msg, "li">[] =>
  pipe(
    items,
    Arr.map((heading) => TocItem({ html, heading })),
  );

/** @stability experimental */
export const EntryToc = <Msg>({
  html,
  headings,
}: Readonly<{ html: Html.H<Msg>; headings: readonly Heading[] }>): Option.Option<
  HtmlElement<Msg, "nav">
> =>
  pipe(
    Option.liftPredicate(headings, Arr.isReadonlyArrayNonEmpty),
    Option.map((items) =>
      html.nav
        .class("glass-surface flex flex-col gap-4 p-6 text-sm leading-relaxed")
        .attr("aria-label", messages.text("toc"))
        .children(
          html.p
            .class("font-display text-foreground text-xs tracking-widest")
            .children(messages.text("toc")),
          html.ol.class("flex flex-col gap-2").children(tocItems(html, items)),
        ),
    ),
  );
