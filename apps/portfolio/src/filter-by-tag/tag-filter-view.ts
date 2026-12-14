import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { LocalizedText } from "@masseater.dev/plover";
import { Array as Arr, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import type { TagCount } from "#/filter-by-tag/tag-filter.ts";
import { messages } from "#/messages.ts";

/** @hime5 portfolio.tag-filter.all-key */
const ALL_KEY = "";

const TagLink = <Msg>({
  html,
  active,
  label,
  href,
  key,
}: Readonly<{
  html: Html.H<Msg>;
  active: boolean;
  label: LocalizedText;
  href: string;
  key: string;
}>): HtmlElement<Msg, "li"> => {
  const current = Option.getOrUndefined(Option.liftPredicate("page" as const, () => active));
  return html.li
    .key(key)
    .class("max-w-full shrink-0")
    .children(
      html.a
        .class(
          "ring-foreground/10 hover:text-foreground/80 aria-[current=page]:ring-foreground/60 aria-[current=page]:text-foreground block max-w-full truncate rounded-full px-2 py-0.5 tracking-widest uppercase ring-1 transition-colors",
        )
        .attrs({
          href,
          title: label,
          "aria-current": current,
        })
        .children(label),
    );
};

/** @stability experimental */
export const TagFilter = <Msg>({
  html,
  activeTag,
  counts,
  hrefOf,
}: Readonly<{
  html: Html.H<Msg>;
  activeTag: Option.Option<string>;
  counts: readonly TagCount[];
  hrefOf: (tag: Option.Option<string>) => string;
}>): HtmlElement<Msg, "ul"> => {
  const allHref = hrefOf(Option.none());
  return html.ul
    .class(
      "text-foreground/50 font-display xl:below-site-header-gap -mx-4 flex scrollbar-none gap-2 overflow-x-auto mask-r-from-85% px-4 py-1 text-xs xl:sticky xl:col-start-3 xl:row-start-1 xl:mx-0 xl:min-w-0 xl:flex-col xl:items-end xl:overflow-visible xl:mask-none xl:px-0",
    )
    .attrs({ "aria-label": messages.text("filterByTag"), role: "list" })
    .children(
      TagLink({
        html,
        active: Option.isNone(activeTag),
        label: messages.text("allTags"),
        href: allHref,
        key: ALL_KEY,
      }),
      ...pipe(
        counts,
        Arr.map(({ tag, count }) =>
          TagLink({
            html,
            active: Option.contains(activeTag, tag),
            label: messages.text("tagCount", { tag, count }),
            href: hrefOf(Option.some(tag)),
            key: tag,
          }),
        ),
      ),
    );
};
