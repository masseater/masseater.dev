import type { LocalizedText } from "@masseater.dev/plover";
import { Badge, GutterSide, Link, Rail, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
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
  return html.li.key(key).children(
    Badge(Link(html, { href, quiet: true }), { outline: true })
      .attrs({ title: label, "aria-current": current })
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
}>): HtmlElement<Msg, "nav"> =>
  GutterSide(html.nav)
    .attr("aria-label", messages.text("filterByTag"))
    .children(
      Text(Rail(html.ul, { item: "fit" }), { caps: true, quiet: true }).children(
        TagLink({
          html,
          active: Option.isNone(activeTag),
          label: messages.text("allTags"),
          href: hrefOf(Option.none()),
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
      ),
    );
