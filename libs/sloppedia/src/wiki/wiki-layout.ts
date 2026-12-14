import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import { Option, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { messages, targets } from "#/config/index.ts";
import type { Target } from "#/config/index.ts";

import { WikiLink } from "./wiki-link.ts";
import type { WikiView } from "./wiki-view.ts";

/** @hime5 sloppedia.wiki-layout.path-data */
const PATH_DATA = "d";

/** @hime5 sloppedia.wiki-layout.globe */
const GLOBE =
  "M32 5a25 25 0 0 1 25 25c0 9.3-5.1 17.4-12.6 21.7V57a3 3 0 0 1-6 0v-3.2a25.3 25.3 0 0 1-3.4.4V60a3 3 0 0 1-6 0v-6.4A25 25 0 0 1 32 5z";

/** @hime5 sloppedia.wiki-layout.meridians */
const MERIDIANS =
  "M9 27h46M11 39h42M32 5c-7 7-10 15.5-10 25s3 18 10 24M32 5c7 7 10 15.5 10 25s-3 18-10 24";

const WikiLogo = <Msg>({
  html,
  config,
}: WikiView<Msg>): Html.SvgElement<Msg, never, SVGSVGElement, "svg"> =>
  html.svg
    .class("size-12 shrink-0")
    .attrs({ "aria-hidden": "true", viewBox: "0 0 64 64" })
    .children(
      html.path
        .class("fill-wiki-surface stroke-wiki-subtle")
        .attrs({ [PATH_DATA]: GLOBE, "stroke-width": "2" }),
      html.path
        .class("stroke-wiki-divider fill-none")
        .attrs({ [PATH_DATA]: MERIDIANS, "stroke-width": "1.5" }),
      html.svgText
        .class("fill-wiki-text font-serif")
        .attrs({ "font-size": "30", "text-anchor": "middle", x: "32", y: "40" })
        .children(verbatim(config.logoLetter)),
    );

const WikiWordmark = <Msg>({ html, config }: WikiView<Msg>): HtmlElement<Msg, "span"> =>
  html.span
    .class("flex flex-col")
    .children(
      html.span
        .class("text-wiki-text font-serif text-2xl leading-tight")
        .children(verbatim(config.name)),
      html.span.class("text-wiki-subtle text-xs").children(config.tagline()),
    );

const navItem = <Msg>(
  { html, config }: WikiView<Msg>,
  target: Target,
  label: string,
): HtmlElement<Msg, "li"> =>
  html.li.children(WikiLink({ html, config, target, children: [label] }));

const WikiNav = <Msg>(options: WikiView<Msg>): HtmlElement<Msg, "nav"> => {
  const { html, config } = options;
  const home = pipe(
    config.home,
    Option.map(({ label }) => navItem(options, targets.home, verbatim(label))),
    Option.toArray,
  );
  const main = messages.text("mainPage");
  const categories = messages.text("categories");
  return html.nav
    .class("ms-auto text-sm")
    .attrs({ "aria-label": messages.text("nav", { name: config.name }) })
    .children(
      html.ul
        .class("flex flex-wrap gap-x-4 gap-y-1")
        .children(
          navItem(options, targets.main, main),
          navItem(options, targets.categories, categories),
          ...home,
        ),
    );
};

const WikiHeader = <Msg>(options: WikiView<Msg>): HtmlElement<Msg, "header"> => {
  const { html, config } = options;
  const brand = WikiLink({
    html,
    config,
    target: targets.main,
    className: "flex items-center gap-3",
    children: [WikiLogo(options), WikiWordmark(options)],
  });
  return html.header
    .class("border-wiki-divider bg-wiki-paper border-b")
    .children(
      html.div
        .class("mx-auto flex max-w-7xl flex-wrap items-center gap-x-8 gap-y-2 px-4 py-3")
        .children(brand, WikiNav(options)),
    );
};

/** @stability experimental */
export const WikiLayout = <Msg>({
  html,
  config,
  children,
}: WikiView<Msg> & Readonly<{ children: View.Children<Msg, never> }>): HtmlElement<Msg, "div"> =>
  html.div
    .class("wiki-root bg-wiki-paper text-wiki-text flex min-h-dvh flex-col font-sans")
    .children(WikiHeader({ html, config }), ...children);
