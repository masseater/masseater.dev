import { verbatim } from "@r_masseater/plover";
import { Cluster, List, Page, Stack, Text } from "@r_masseater/plover/ui";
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

/** @hime5 sloppedia.wiki-layout.logo-size */
const LOGO_SIZE = "48";

const WikiLogo = <Msg>({
  html,
  config,
}: WikiView<Msg>): Html.SvgElement<Msg, never, SVGSVGElement, "svg"> =>
  html.svg
    .attrs({
      "aria-hidden": "true",
      viewBox: "0 0 64 64",
      width: LOGO_SIZE,
      height: LOGO_SIZE,
      fill: "none",
      stroke: "currentColor",
    })
    .children(
      html.path.attrs({ [PATH_DATA]: GLOBE, "stroke-width": "2" }),
      html.path.attrs({ [PATH_DATA]: MERIDIANS, "stroke-width": "1.5", opacity: "0.5" }),
      html.svgText
        .attrs({
          "font-size": "30",
          "text-anchor": "middle",
          x: "32",
          y: "40",
          fill: "currentColor",
          stroke: "none",
        })
        .children(verbatim(config.logoLetter)),
    );

const WikiWordmark = <Msg>({
  html,
  config,
}: WikiView<Msg>): ReturnType<Html.H<Msg>["span"]["attr"]> =>
  Stack(html.span, { gap: "none" }).children(
    Text(html.span, { size: "xl" }).children(verbatim(config.name)),
    Text(html.span, { size: "xs", quiet: true }).children(config.tagline()),
  );

const navItem = <Msg>(
  { html, config }: WikiView<Msg>,
  target: Target,
  label: string,
): ReturnType<Html.H<Msg>["li"]["attr"]> =>
  html.li.children(WikiLink({ html, config, target, children: [label] }));

const WikiNav = <Msg>(options: WikiView<Msg>): ReturnType<Html.H<Msg>["nav"]["attr"]> => {
  const { html, config } = options;
  const home = pipe(
    config.home,
    Option.map(({ label }) => navItem(options, targets.home, verbatim(label))),
    Option.toArray,
  );
  const items = [
    navItem(options, targets.main, messages.text("mainPage")),
    navItem(options, targets.categories, messages.text("categories")),
    ...home,
  ];
  const list = Text(List(html.ul, { inline: true }), { size: "sm" }).children(...items);
  return html.nav
    .attrs({ "aria-label": messages.text("nav", { name: config.name }) })
    .children(list);
};

const WikiHeader = <Msg>(options: WikiView<Msg>): ReturnType<Html.H<Msg>["header"]["attr"]> => {
  const { html, config } = options;
  const logo = Text(html.span, { quiet: true }).children(WikiLogo(options));
  const brand = WikiLink({
    html,
    config,
    target: targets.main,
    accent: false,
    children: [
      Cluster(html.span, { gap: "sm", nowrap: true }).children(logo, WikiWordmark(options)),
    ],
  });
  return Page(html.header, { width: "xl", gap: "none", padding: "md" }).children(
    Cluster(html.div, { justify: "between", gap: "md" }).children(brand, WikiNav(options)),
  );
};

/** @stability experimental */
export const WikiLayout = <Msg>({
  html,
  config,
  children,
}: WikiView<Msg> & Readonly<{ children: View.Children<Msg, never> }>): ReturnType<
  Html.H<Msg>["div"]["attr"]
> => Stack(html.div, { gap: "none" }).children(WikiHeader({ html, config }), ...children);
