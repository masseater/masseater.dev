import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import { Array as Arr, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/messages.ts";
import { staffRoleLabel } from "#/part/part.ts";
import type { Named, PartRow, StaffRole } from "#/part/part.ts";
import { PersonLink } from "#/person/index.ts";
import { SongLink } from "#/song/index.ts";
import { VideoLink } from "#/video/index.ts";
import type { PartStartLink } from "#/video/index.ts";

/** @hime5 med-db.part-bits.chip */
const CHIP = "bg-screen text-comment-cyan rounded-full px-2 py-0.5 text-xs font-bold tabular-nums";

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
          html.span
            .key(key)
            .class("rounded-full border px-2 py-0.5 text-xs")
            .children(
              html.span.class("text-muted-foreground").children(label),
              html.span.class("font-bold tabular-nums").children(verbatim(value)),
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
    onNone: () => html.span.class("text-base font-bold").children(verbatim(label ?? "")),
    onSome: (found) =>
      html.span
        .class("flex flex-col gap-1")
        .children(
          html.span.class("text-base font-bold").children(SongLink(html, found)),
          html.span.class("text-muted-foreground text-sm").children(verbatim(label ?? "")),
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
      html.span
        .class("flex items-center gap-2 text-sm")
        .children(
          html.span
            .class("bg-accent rounded-sm px-1.5 text-xs font-bold")
            .children(messages.text("quoted")),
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
      html.span
        .key(role)
        .class("flex flex-wrap items-center gap-x-2 gap-y-1 text-sm")
        .children(
          html.span
            .class(
              "bg-secondary flex size-5 items-center justify-center rounded-sm text-xs font-bold",
            )
            .children(staffRoleLabel(role)),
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
          html.span.class(CHIP).children(verbatim(label)),
        onSome: (url) =>
          html.a
            .class(CHIP, "hover:underline")
            .attrs({ href: url, target: "_blank", rel: "noreferrer" })
            .children(verbatim(label)),
      }),
    ),
    Option.toArray,
  );
