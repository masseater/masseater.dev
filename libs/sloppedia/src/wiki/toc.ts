import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import { Array as Arr, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { numbered } from "#/article/index.ts";
import type { Heading, NumberedHeading } from "#/article/index.ts";

/** @stability experimental */
export type TocOptions<Msg> = Readonly<{
  html: Html.H<Msg>;
  label: string;
  headings: readonly Heading[];
}>;

/** @hime5 sloppedia.toc.item-class */
export const TOC_ITEM_CLASS = { section: "", subsection: "ps-4" } as const;

const tocItem = <Msg>(html: Html.H<Msg>, heading: NumberedHeading): HtmlElement<Msg, "li"> => {
  const number = verbatim(heading.number);
  const value = verbatim(heading.value);
  return html.li
    .key(heading.id)
    .class(TOC_ITEM_CLASS[heading.level])
    .children(
      html.a
        .class("text-wiki-link flex gap-2 hover:underline")
        .attrs({ href: `#${heading.id}` })
        .children(html.span.class("text-wiki-subtle").children(number), html.span.children(value)),
    );
};

const TocList = <Msg>(html: Html.H<Msg>, headings: readonly Heading[]): HtmlElement<Msg, "ol"> =>
  html.ol.class("flex flex-col gap-1 text-sm").children(
    pipe(
      numbered(headings),
      Arr.map((heading) => tocItem(html, heading)),
    ),
  );

/** @stability experimental */
export const SideToc = <Msg>({
  html,
  label,
  headings,
}: TocOptions<Msg>): HtmlElement<Msg, "aside"> => {
  const nav = pipe(
    Arr.of(headings),
    Arr.filter(Arr.isReadonlyArrayNonEmpty),
    Arr.map((found) =>
      html.nav
        .class("flex flex-col gap-2")
        .attrs({ "aria-label": label })
        .children(
          html.p.class("border-wiki-divider border-b pb-1 text-sm font-bold").children(label),
          TocList(html, found),
        ),
    ),
  );
  return html.aside
    .class("hidden w-56 shrink-0 lg:block")
    .children(html.div.class("sticky top-4").children(...nav));
};

/** @stability experimental */
export const InlineToc = <Msg>({
  html,
  label,
  headings,
}: TocOptions<Msg>): View.Children<Msg, never> =>
  pipe(
    Arr.of(headings),
    Arr.filter(Arr.isReadonlyArrayNonEmpty),
    Arr.map((found) =>
      html.details
        .class("bg-wiki-surface border-wiki-border mt-4 border p-3 lg:hidden")
        .children(
          html.summary.class("cursor-pointer text-sm font-bold").children(label),
          html.nav.class("mt-2").attrs({ "aria-label": label }).children(TocList(html, found)),
        ),
    ),
  );
