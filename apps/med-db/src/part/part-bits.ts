import { verbatim } from "@masseater.dev/plover";
import { Badge, Cluster, Link, Stack, Text, Tone } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/messages.ts";
import { staffRoleLabel } from "#/part/part.ts";
import type { Named, PartRow, StaffRole } from "#/part/part.ts";
import { PersonLink } from "#/person/index.ts";
import { SongLink } from "#/song/index.ts";
import { VideoLink } from "#/video/index.ts";
import type { PartStartLink } from "#/video/index.ts";

const facts = () =>
  [
    { key: "bpm", label: verbatim("BPM") },
    { key: "bars", label: messages.text("bars") },
  ] as const;

/** @stability experimental */
export const PartFacts = <Msg>(
  html: Html.H<Msg>,
  part: PartRow,
): readonly HtmlElement<Msg, "span">[] =>
  pipe(
    facts(),
    Arr.flatMap(({ key, label }) =>
      pipe(
        Option.fromNullOr(part[key]),
        Option.map((value) =>
          Badge(html.span, { tone: Tone.secondary })
            .key(key)
            .children(
              Text(html.span, { quiet: true }).children(label),
              Text(html.span, { bold: true, numeric: true }).children(verbatim(value)),
            ),
        ),
        Option.toArray,
      ),
    ),
  );

/** @stability experimental */
export const PartTitle = <Msg>(
  html: Html.H<Msg>,
  { song, label }: Readonly<{ song: Named | null; label: string | null }>,
): HtmlElement<Msg, "span"> =>
  Option.match(Option.fromNullOr(song), {
    onNone: () => Text(html.span, { bold: true }).children(verbatim(label ?? "")),
    onSome: (found) =>
      Stack(html.span, { gap: "xs" }).children(
        Text(html.span, { bold: true }).children(SongLink(html, found)),
        Text(html.span, { quiet: true, size: "sm" }).children(verbatim(label ?? "")),
      ),
  });

/** @stability experimental */
export const PartQuote = <Msg>(
  html: Html.H<Msg>,
  video: Named | null,
): readonly HtmlElement<Msg, "span">[] =>
  pipe(
    Option.fromNullOr(video),
    Option.map((found) =>
      Text(Cluster(html.span, { gap: "sm", align: "center" }), { size: "sm" }).children(
        Badge(html.span, { tone: Tone.accent }).children(messages.text("quoted")),
        VideoLink(html, found),
      ),
    ),
    Option.toArray,
  );

/** @stability experimental */
export const PartStaff = <Msg>(
  html: Html.H<Msg>,
  { part, role }: Readonly<{ part: PartRow; role: StaffRole }>,
): readonly HtmlElement<Msg, "span">[] =>
  pipe(
    part.staff,
    Arr.filter((credit) => credit.role === role),
    Option.liftPredicate(Arr.isReadonlyArrayNonEmpty),
    Option.map((credits) =>
      Text(Cluster(html.span, { gap: "sm", align: "center" }), { size: "sm" })
        .key(role)
        .children(
          Badge(html.span, { tone: Tone.secondary }).children(staffRoleLabel(role)),
          ...pipe(
            credits,
            Arr.map(({ person }) => PersonLink(html, person).key(person.id.toString())),
          ),
        ),
    ),
    Option.toArray,
  );

/** @stability experimental */
export const PartStart = <Msg>(
  html: Html.H<Msg>,
  start: Option.Option<PartStartLink>,
): readonly (HtmlElement<Msg, "span"> | HtmlElement<Msg, "a">)[] =>
  pipe(
    start,
    Option.map(({ label, href }) =>
      Option.match(href, {
        onNone: (): HtmlElement<Msg, "span"> | HtmlElement<Msg, "a"> =>
          Badge(html.span, { tone: "screen" }).children(verbatim(label)),
        onSome: (url) =>
          Badge(Link(html, { href: url, external: true }), { tone: "screen" }).children(
            verbatim(label),
          ),
      }),
    ),
    Option.toArray,
  );
