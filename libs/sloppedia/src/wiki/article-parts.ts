import { verbatim } from "@r_masseater/plover";
import { Cluster, Link, List, Surface, Text, tones } from "@r_masseater/plover/ui";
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
      html.li.children(
        Link(html, {
          href: href(slug),
          external: true,
          quiet: true,
          tone: tones().primary,
        }).children(label),
      ),
    ),
    Option.toArray,
  );

/** @internal */
export const ArticleTabs = <Msg>(
  { html, config }: WikiView<Msg>,
  slug: string,
): ReturnType<Html.H<Msg>["div"]["attr"]> => {
  const tabs = [
    ...tabLink(html, slug, [config.sourceOf, messages.text("source")]),
    ...tabLink(html, slug, [config.historyOf, messages.text("history")]),
  ];
  const row = Cluster(html.div, { justify: "between", align: "baseline" });
  return Text(row, { size: "sm" }).children(
    Text(html.span, { bold: true }).children(messages.text("article")),
    List(html.ul, { inline: true }).children(...tabs),
  );
};

const categoryItem = <Msg>(
  { html, config }: WikiView<Msg>,
  tag: string,
): ReturnType<Html.H<Msg>["li"]["attr"]> => {
  const link = WikiLink({ html, config, target: targets.category(tag), children: [verbatim(tag)] });
  return html.li.key(tag).children(link);
};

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
      const heading = WikiLink({
        html,
        config,
        target: targets.categories,
        children: [messages.text("category")],
      });
      const box = Surface(html.nav, { tone: tones().muted, padding: "sm" });
      return Text(box, { size: "sm" })
        .attrs({ "aria-label": messages.text("category") })
        .children(
          Cluster(html.div).children(
            heading,
            List(html.ul, { inline: true, divided: true }).children(items),
          ),
        );
    }),
  );
};
