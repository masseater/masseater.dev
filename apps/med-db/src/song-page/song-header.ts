import { formatNumber, verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { ButtonLink, Cluster, Heading, Stack, Surface, Text, Tone } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import type { SongDetail } from "#/catalog-views/index.ts";
import { Accent } from "#/theme.ts";
import { messages, NameLine } from "#/ui/index.ts";

const counter = <Msg>(
  html: Html.H<Msg>,
  { label, value }: Readonly<{ label: LocalizedText; value: number }>,
): HtmlElement<Msg, "span"> => {
  const unit = Text(html.span, { size: "sm" }).children(messages.text("unit"));
  const amount = Text(html.span, {
    display: true,
    tone: Tone.primary,
    size: "xl",
    numeric: true,
  }).children(formatNumber(value));
  return Surface(html.span, { padding: "sm", gap: "xs" }).children(
    Text(html.span, { quiet: true, size: "xs", bold: true }).children(label),
    Cluster(html.span, { gap: "xs", align: "baseline" }).children(amount, unit),
  );
};

const aliasLine = <Msg>(
  html: Html.H<Msg>,
  aliases: readonly string[],
): readonly HtmlElement<Msg, "p">[] =>
  NameLine(html, aliases, (names) => messages.text("altTitles", { names }));

const original = <Msg>(html: Html.H<Msg>, url: string | null): readonly HtmlElement<Msg, "a">[] =>
  pipe(
    Option.fromNullOr(url),
    Option.map((href) =>
      ButtonLink(html, { href, variant: "outline" })
        .attrs({ target: "_blank", rel: "noreferrer" })
        .children(messages.text("openOriginal")),
    ),
    Option.toArray,
  );

const summary = <Msg>(html: Html.H<Msg>, song: SongDetail): HtmlElement<Msg, "div"> =>
  Stack(html.div, { gap: "sm", align: "start" }).children(
    Text(html.span, { tone: Accent.cyan, size: "sm", bold: true }).children(
      messages.text("songKicker"),
    ),
    Heading(html, { level: 1, size: "xl" }).children(verbatim(song.title)),
    aliasLine(html, song.aliases),
    original(html, song.url),
  );

/** @stability experimental */
export const SongHeader = <Msg>(
  html: Html.H<Msg>,
  song: SongDetail,
): HtmlElement<Msg, "header"> => {
  const counters = Cluster(html.div, { gap: "sm", nowrap: true }).children(
    counter(html, { label: messages.text("usedMedleys"), value: song.direct.length }),
    counter(html, { label: messages.text("viaQuote"), value: song.indirect.length }),
  );
  return Surface(html.header, { tone: "screen", padding: "lg" }).children(
    Cluster(html.div, { gap: "lg", justify: "between", align: "end" }).children(
      summary(html, song),
      counters,
    ),
  );
};
