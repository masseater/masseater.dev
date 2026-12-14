import { verbatim } from "@masseater.dev/plover";
import {
  Cluster,
  Heading as Title,
  Link,
  List,
  Stack,
  Sticky,
  Surface,
  Text,
  Tone,
} from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, Option, pipe } from "effect";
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

/** @hime5 sloppedia.toc.section-group */
type Group = Readonly<{ section: NumberedHeading; subsections: readonly NumberedHeading[] }>;

const grouped = (headings: readonly NumberedHeading[]): readonly Group[] =>
  Arr.reduce(headings, Arr.empty<Group>(), (groups, heading) => {
    if (heading.level === "section") {
      return Arr.append(groups, { section: heading, subsections: [] });
    }
    return Option.match(Arr.last(groups), {
      onNone: () => Arr.append(groups, { section: heading, subsections: [] }),
      onSome: (last) =>
        Arr.append(Arr.dropRight(groups, 1), {
          section: last.section,
          subsections: Arr.append(last.subsections, heading),
        }),
    });
  });

const tocLink = <Msg>(html: Html.H<Msg>, heading: NumberedHeading): HtmlElement<Msg, "a"> =>
  Link(html, { href: `#${heading.id}`, quiet: true, tone: Tone.primary }).children(
    Cluster(html.span, { gap: "xs", nowrap: true }).children(
      Text(html.span, { quiet: true, numeric: true }).children(verbatim(heading.number)),
      html.span.children(verbatim(heading.value)),
    ),
  );

const subsectionList = <Msg>(
  html: Html.H<Msg>,
  subsections: readonly NumberedHeading[],
): View.Children<Msg, never> =>
  pipe(
    Arr.of(subsections),
    Arr.filter(Arr.isReadonlyArrayNonEmpty),
    Arr.map((found) =>
      List(html.ol, { gap: "xs" }).children(
        pipe(
          found,
          Arr.map((heading) => html.li.key(heading.id).children(tocLink(html, heading))),
        ),
      ),
    ),
  );

const TocList = <Msg>(html: Html.H<Msg>, headings: readonly Heading[]): HtmlElement<Msg, "ol"> =>
  Text(List(html.ol, { gap: "xs" }), { size: "sm" }).children(
    pipe(
      grouped(numbered(headings)),
      Arr.map(({ section, subsections }) =>
        Stack(html.li.key(section.id)).children(
          tocLink(html, section),
          ...subsectionList(html, subsections),
        ),
      ),
    ),
  );

const TocBox = <Msg>(
  html: Html.H<Msg>,
  label: string,
  headings: readonly [Heading, ...Heading[]],
): HtmlElement<Msg, "nav"> =>
  Surface(html.nav, { tone: Tone.muted, padding: "sm" })
    .attr("aria-label", label)
    .children(Title(html, { level: 2, size: "xs" }).children(label), TocList(html, headings));

/** @stability experimental */
export const SideToc = <Msg>({
  html,
  label,
  headings,
}: TocOptions<Msg>): HtmlElement<Msg, "aside"> =>
  html.aside.children(
    ...pipe(
      Arr.of(headings),
      Arr.filter(Arr.isReadonlyArrayNonEmpty),
      Arr.map((found) => Sticky(html.div).children(TocBox(html, label, found))),
    ),
  );
