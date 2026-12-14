import { portfolio, sectionUrl } from "@r_masseater/react-ui/portfolio";
import { Array as Arr, Record as Rec, String as Str, pipe } from "effect";
import type { Html } from "effect/ui/html";

import type { HtmlElement } from "#/element-types.ts";

import { WavyName } from "./wavy-name.ts";

/** @hime5 effect-ui.ui.portfolio-header.link */
type Link = Readonly<{ label: string; href: string }>;

const Logo = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "a"> =>
  WavyName({ html, name: portfolio.name, href: `${portfolio.url}/`, className: "text-3xl" });

const SocialLink = <Msg>(html: Html.H<Msg>, { label, href }: Link): HtmlElement<Msg, "li"> =>
  html.li.key(href).children(
    html.a
      .class("stage-link px-2 py-3")
      .attrs({ href, translate: "no" })
      .style({ viewTransitionName: `social-${Str.toLowerCase(label)}` })
      .children(label),
  );

const SectionLink = <Msg>(
  html: Html.H<Msg>,
  [category, title]: readonly [string, string],
): HtmlElement<Msg, "li"> =>
  html.li.key(category).children(
    html.a
      .class("stage-link px-2 py-3")
      .attrs({ href: sectionUrl(category), translate: "no" })
      .children(html.span.style({ viewTransitionName: `category-${category}` }).children(title)),
  );

const SocialLinks = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "ul"> =>
  html.ul
    .class("flex justify-end sm:gap-x-4")
    .attr("role", "list")
    .children(
      pipe(
        portfolio.links,
        Arr.map((link) => SocialLink(html, link)),
      ),
    );

const SectionLinks = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "nav"> => {
  const sections = pipe(
    Rec.toEntries(portfolio.sections),
    Arr.map((section) => SectionLink(html, section)),
  );
  return html.nav
    .attr("aria-label", portfolio.name)
    .children(html.ul.class("flex flex-wrap justify-center gap-x-4").children(sections));
};

/** @stability experimental */
export const PortfolioHeader = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "header"> =>
  html.header
    .class("flex flex-col items-center gap-6 px-6 pt-8")
    .children(
      html.div
        .class("flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2")
        .children(Logo(html), SocialLinks(html)),
      SectionLinks(html),
    );
