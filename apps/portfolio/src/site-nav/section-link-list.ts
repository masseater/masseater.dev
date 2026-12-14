import { verbatim } from "@masseater.dev/plover";
import { Cluster, CurrentMark, Link, Morph, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { externalSectionUrl, sectionMeta, sectionPath, sections } from "#/config/index.ts";
import type { Section } from "#/config/index.ts";
import { messages } from "#/messages.ts";

const currentOf = (active: boolean): "page" | undefined =>
  Option.getOrUndefined(Option.liftPredicate("page" as const, () => active));

const SectionLink = <Msg>({
  html,
  section,
  current,
}: Readonly<{
  html: Html.H<Msg>;
  section: Section;
  current: Option.Option<Section>;
}>): HtmlElement<Msg, "li"> => {
  const external = externalSectionUrl(section);
  const active = Option.isNone(external) && Option.contains(current, section);
  const href = Option.getOrElse(external, () => sectionPath(section));
  const mark = pipe(
    Option.liftPredicate(html.span, () => active),
    Option.map(CurrentMark),
    Option.toArray,
  );
  return html.li.key(section).children(
    Link(html, { href, quiet: true })
      .attrs({ "aria-current": currentOf(active), translate: "no" })
      .children(
        Morph(html.span, `category-${section}`).children(
          verbatim(sectionMeta[section].title),
          ...mark,
        ),
      ),
  );
};

/** @stability experimental */
export const SectionLinkList = <Msg>({
  html,
  current,
}: Readonly<{ html: Html.H<Msg>; current: Option.Option<Section> }>): HtmlElement<Msg, "nav"> =>
  html.nav.attr("aria-label", messages.text("sections")).children(
    Text(Cluster(html.ul, { justify: "center", gap: "lg", nowrap: true }), {
      size: "sm",
      caps: true,
    }).children(
      pipe(
        sections,
        Arr.map((section) => SectionLink({ html, section, current })),
      ),
    ),
  );
