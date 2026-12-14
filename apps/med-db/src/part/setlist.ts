import { formatNumber, verbatim } from "@masseater.dev/plover";
import { Badge, Cluster, List, Stack, Surface, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { STAFF_ROLE } from "#/catalog/index.ts";
import type { PartRow, StaffRole } from "#/part/part.ts";
import { Accent } from "#/theme.ts";
import { partStart } from "#/video/index.ts";
import type { Watchable } from "#/video/index.ts";

import { PartFacts, PartQuote, PartStaff, PartStart, PartTitle } from "./part-bits.ts";

const MARK_COLORS = [
  Accent.pink,
  Accent.yellow,
  Accent.cyan,
  Accent.green,
  Accent.orange,
  Accent.purple,
] as const;

const markColor = (position: number): (typeof MARK_COLORS)[number] =>
  Option.getOrElse(Arr.get(MARK_COLORS, position % MARK_COLORS.length), () => Accent.pink);

const textOf = <Msg>(
  html: Html.H<Msg>,
  { text, quiet }: Readonly<{ text: string | null; quiet: boolean }>,
): readonly HtmlElement<Msg, "span">[] =>
  pipe(
    Option.fromNullOr(text),
    Option.map((shown) =>
      Text(html.span, { quiet, size: "sm" }).attr("translate", "no").children(verbatim(shown)),
    ),
    Option.toArray,
  );

const heading = <Msg>(
  html: Html.H<Msg>,
  { part, source }: Readonly<{ part: PartRow; source: Watchable }>,
): HtmlElement<Msg, "span"> => {
  const start = PartStart(html, partStart({ source, startSec: part.startSec }));
  const title = Stack(html.span, { gap: "xs" }).children(
    PartTitle(html, part),
    PartQuote(html, part.refVideo),
  );
  return Cluster(html.span, { gap: "sm", align: "start" }).children(start, title);
};

const facts = <Msg>(html: Html.H<Msg>, part: PartRow): HtmlElement<Msg, "span"> => {
  const staff = (role: StaffRole): readonly HtmlElement<Msg, "span">[] =>
    PartStaff(html, { part, role });
  return Cluster(html.span, { gap: "sm", align: "center" }).children(
    PartFacts(html, part),
    staff(STAFF_ROLE.audio),
    staff(STAFF_ROLE.video),
    staff(STAFF_ROLE.other),
  );
};

const body = <Msg>(
  html: Html.H<Msg>,
  { part, source }: Readonly<{ part: PartRow; source: Watchable }>,
): HtmlElement<Msg, "span"> =>
  Stack(html.span, { gap: "sm" }).children(
    heading(html, { part, source }),
    facts(html, part),
    textOf(html, { text: part.note, quiet: true }),
    textOf(html, { text: part.comment, quiet: false }),
  );

const mark = <Msg>(html: Html.H<Msg>, position: number): HtmlElement<Msg, "span"> =>
  Badge(Text(html.span, { display: true }), { tone: markColor(position) }).children(
    formatNumber(position),
  );

const SetlistItem = <Msg>(
  html: Html.H<Msg>,
  { part, source }: Readonly<{ part: PartRow; source: Watchable }>,
): HtmlElement<Msg, "li"> =>
  Cluster(html.li, { gap: "md", align: "start", nowrap: true, padding: "md" })
    .key(part.id.toString())
    .children(mark(html, part.position), body(html, { part, source }));

/** @stability experimental */
export const Setlist = <Msg>(
  html: Html.H<Msg>,
  { source, parts }: Readonly<{ source: Watchable; parts: readonly PartRow[] }>,
): HtmlElement<Msg, "div"> =>
  Surface(html.div, { padding: "none", gap: "none" }).children(
    List(html.ol, { divided: true })
      .attr("role", "list")
      .children(
        pipe(
          parts,
          Arr.map((part) => SetlistItem(html, { part, source })),
        ),
      ),
  );
