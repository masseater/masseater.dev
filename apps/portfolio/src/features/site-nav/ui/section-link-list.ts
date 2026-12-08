import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import type { Direction } from "#/features/site-nav/model/direction.ts";
import { externalSectionUrl, sectionPath, sections } from "#/shared/config/index.ts";
import type { Section } from "#/shared/config/index.ts";

import { LINK_CLASS } from "./link-class.ts";
import { LinkList } from "./link-list.ts";
import { NavLabel } from "./nav-label.ts";

/** @hime5 portfolio.section-link-list.label */
const LABEL = "セクション";

/** @hime5 portfolio.section-link-list.nav-class */
const NAV_CLASS = { row: "", header: "max-sm:basis-full" } as const;

const SectionLink = <Msg>({
  html,
  direction,
  section,
  current,
}: Readonly<{
  html: Html.H<Msg>;
  direction: Direction;
  section: Section;
  current: Option.Option<Section>;
}>): HtmlElement<Msg, "li"> => {
  const external = externalSectionUrl(section);
  const active = Option.isNone(external) && Option.contains(current, section);
  const href = Option.getOrElse(external, () => sectionPath(section));
  return html.li.key(section).children(
    html.a
      .class(`stage-link ${LINK_CLASS[direction]}`, active && "text-foreground")
      .attr("href", href)
      .children(NavLabel({ html, active, section })),
  );
};

/** @stability experimental */
export const SectionLinkList = <Msg>({
  html,
  direction,
  current,
}: Readonly<{
  html: Html.H<Msg>;
  direction: Direction;
  current: Option.Option<Section>;
}>): HtmlElement<Msg, "nav"> => {
  const links = pipe(
    sections,
    Arr.map((section) => SectionLink({ html, direction, section, current })),
  );
  return html.nav
    .class(NAV_CLASS[direction])
    .attr("aria-label", LABEL)
    .children(LinkList({ html, direction }).children(links));
};
