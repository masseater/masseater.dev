import { formatNumber, verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { Badge, Tone } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import type { PersonDetail } from "#/catalog-views/index.ts";
import { RevealMessage } from "#/model/index.ts";
import { revealed } from "#/revealed.ts";
import { SongLink } from "#/song/index.ts";
import { Accent } from "#/theme.ts";
import { Cell, DataTable, MoreRows, Row, Titled, messages } from "#/ui/index.ts";
import type { HtmlRow } from "#/ui/index.ts";
import { VideoLink } from "#/video/index.ts";

const roleLabel = (role: Credit["role"]): LocalizedText =>
  ({
    audio: () => messages.text("creditAudio"),
    video: () => messages.text("creditVideo"),
    other: () => messages.text("creditOther"),
  })[role]();

/** @stability experimental */
export const creditHeadings = (): readonly LocalizedText[] => [
  messages.text("videosTitle"),
  messages.text("partNumber"),
  messages.text("songsTitle"),
  messages.text("role"),
];

const ROLE_TONE = {
  audio: Accent.cyan,
  video: Accent.pink,
  other: Tone.secondary,
} as const;

/** @stability experimental */
export type Credit = PersonDetail["credits"][number];

const songCell = <Msg>(html: Html.H<Msg>, part: Credit["part"]): HtmlElement<Msg, "td"> =>
  Cell(html, "default").children(
    Option.match(Option.fromNullOr(part.song), {
      onNone: () => verbatim(part.label ?? ""),
      onSome: (song) => SongLink(html, song),
    }),
  );

/** @stability experimental */
export const creditRow = <Msg>(html: Html.H<Msg>, { role, part }: Credit): HtmlRow<Msg> => {
  const badge = Badge(html.span, { tone: ROLE_TONE[role] }).children(roleLabel(role));
  return Row(html)
    .key(`${part.id.toString()}-${role}`)
    .children(
      Cell(html, "default").children(VideoLink(html, part.video)),
      Cell(html, "number").children(formatNumber(part.position)),
      songCell(html, part),
      Cell(html, "default").children(badge),
    );
};

/** @stability experimental */
export type RevealMsg = typeof RevealMessage.Type;

/** @stability experimental */
export const PersonCredits = (
  html: Html.H<RevealMsg>,
  { person, count }: Readonly<{ person: PersonDetail; count: number }>,
): HtmlElement<RevealMsg, "section"> => {
  const { shown, hasMore } = revealed(person.credits, count);
  const rows = pipe(
    shown,
    Arr.map((credit) => creditRow(html, credit)),
  );
  const more = MoreRows(html, { shown: count, hasMore, reached: RevealMessage.ReachedEnd() });
  const table = DataTable(html, {
    label: messages.text("personCredits"),
    headings: creditHeadings(),
    rows,
  });
  return Titled(html, { title: messages.text("personCredits"), count: person.credits.length }, [
    table,
    ...more,
  ]);
};
