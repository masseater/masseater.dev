import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import { Array as Arr, Option, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { messages, targets } from "#/config/index.ts";

import { WikiLink } from "./wiki-link.ts";
import type { WikiView } from "./wiki-view.ts";

const tabLink = <Msg>(
  html: Html.H<Msg>,
  slug: string,
  [hrefOf, label]: readonly [Option.Option<(slug: string) => string>, string],
): View.Children<Msg, never> =>
  pipe(
    hrefOf,
    Option.map((href) =>
      html.a
        .class("text-wiki-link px-2 py-1 hover:underline")
        .attrs({ href: href(slug), rel: "noreferrer", target: "_blank" })
        .children(label),
    ),
    Option.toArray,
  );

/** @internal */
export const ArticleTabs = <Msg>(
  { html, config }: WikiView<Msg>,
  slug: string,
): HtmlElement<Msg, "div"> => {
  const source = messages.text("source");
  const history = messages.text("history");
  return html.div
    .class("border-wiki-divider flex flex-wrap items-end justify-between gap-2 border-b text-sm")
    .children(
      html.span
        .class("border-wiki-text text-wiki-text border-b-2 px-2 py-1")
        .children(messages.text("article")),
      html.div
        .class("flex flex-wrap")
        .children(
          ...tabLink(html, slug, [config.sourceOf, source]),
          ...tabLink(html, slug, [config.historyOf, history]),
        ),
    );
};

const categoryItem = <Msg>({ html, config }: WikiView<Msg>, tag: string): HtmlElement<Msg, "li"> =>
  html.li
    .key(tag)
    .class("border-wiki-divider border-s px-2 first:border-s-0 first:ps-0")
    .children(WikiLink({ html, config, target: targets.category(tag), children: [verbatim(tag)] }));

/** @internal */
export const CategoryBox = <Msg>(
  options: WikiView<Msg>,
  tags: readonly string[],
): View.Children<Msg, never> => {
  const { html, config } = options;
  return pipe(
    Arr.of(tags),
    Arr.filter(Arr.isReadonlyArrayNonEmpty),
    Arr.map((found) => {
      const items = pipe(
        found,
        Arr.map((tag) => categoryItem(options, tag)),
      );
      return html.nav
        .class("bg-wiki-surface border-wiki-border mt-8 flex flex-wrap gap-x-2 border p-2 text-sm")
        .attrs({ "aria-label": messages.text("category") })
        .children(
          WikiLink({
            html,
            config,
            target: targets.categories,
            children: [messages.text("category")],
          }),
          html.ul.class("flex flex-wrap").children(items),
        );
    }),
  );
};
