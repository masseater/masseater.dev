import type { HtmlElement } from "@masseater.dev/effect-ui";
import { formatNumber, verbatim } from "@masseater.dev/plover";
import { Array as Arr, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { STAFF_ROLE } from "#/catalog/index.ts";
import type { PartRow, StaffRole } from "#/part/part.ts";
import { partStart } from "#/video/index.ts";
import type { Watchable } from "#/video/index.ts";

import { PartFacts, PartQuote, PartStaff, PartStart, PartTitle } from "./part-bits.ts";

/** @hime5 med-db.setlist.mark-colors */
const MARK_COLORS: readonly string[] = [
  "bg-comment-pink",
  "bg-comment-yellow",
  "bg-comment-cyan",
  "bg-comment-green",
  "bg-comment-orange",
  "bg-comment-purple",
];

const markColor = (position: number): string =>
  Option.getOrElse(Arr.get(MARK_COLORS, position % MARK_COLORS.length), () => "bg-comment-pink");

const textOf = <Msg>(
  html: Html.H<Msg>,
  { text, style }: Readonly<{ text: string | null; style: string }>,
): readonly HtmlElement<Msg, "span">[] =>
  pipe(
    Option.fromNullOr(text),
    Option.map((shown) => html.span.class(style).attr("translate", "no").children(verbatim(shown))),
    Option.toArray,
  );

const heading = <Msg>(
  html: Html.H<Msg>,
  { part, source }: Readonly<{ part: PartRow; source: Watchable }>,
): HtmlElement<Msg, "span"> => {
  const start = PartStart(html, partStart({ source, startSec: part.startSec }));
  const title = html.span
    .class("flex min-w-0 flex-col gap-1")
    .children(PartTitle(html, part), PartQuote(html, part.refVideo));
  return html.span.class("flex flex-wrap items-start gap-2").children(start, title);
};

const facts = <Msg>(html: Html.H<Msg>, part: PartRow): HtmlElement<Msg, "span"> => {
  const staff = (role: StaffRole): readonly HtmlElement<Msg, "span">[] =>
    PartStaff(html, { part, role });
  return html.span
    .class("flex flex-wrap items-center gap-2")
    .children(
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
  html.span
    .class("flex min-w-0 flex-1 flex-col gap-2")
    .children(
      heading(html, { part, source }),
      facts(html, part),
      textOf(html, { text: part.note, style: "text-muted-foreground text-xs" }),
      textOf(html, { text: part.comment, style: "text-sm" }),
    );

const mark = <Msg>(html: Html.H<Msg>, position: number): HtmlElement<Msg, "span"> =>
  html.span
    .class(
      "font-display text-primary-foreground flex size-8 shrink-0 items-center justify-center rounded-full text-sm",
      markColor(position),
    )
    .children(formatNumber(position));

const SetlistItem = <Msg>(
  html: Html.H<Msg>,
  { part, source }: Readonly<{ part: PartRow; source: Watchable }>,
): HtmlElement<Msg, "li"> =>
  html.li
    .key(part.id.toString())
    .class("hover:bg-muted flex gap-3 px-3 py-3 transition-colors sm:gap-4 sm:px-5")
    .children(mark(html, part.position), body(html, { part, source }));

/** @stability experimental */
export const Setlist = <Msg>(
  html: Html.H<Msg>,
  { source, parts }: Readonly<{ source: Watchable; parts: readonly PartRow[] }>,
): HtmlElement<Msg, "ol"> =>
  html.ol
    .class("bg-card flex flex-col divide-y overflow-hidden rounded-xl border")
    .attr("role", "list")
    .children(
      pipe(
        parts,
        Arr.map((part) => SetlistItem(html, { part, source })),
      ),
    );
