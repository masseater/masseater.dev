import type { HtmlElement } from "@masseater.dev/effect-ui";
import { formatNumber, verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { buttonVariants } from "@r_masseater/react-ui/button-variants";
import { Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import type { SongDetail } from "#/catalog-views/index.ts";
import { messages, NameLine } from "#/ui/index.ts";

const counter = <Msg>(
  html: Html.H<Msg>,
  { label, value }: Readonly<{ label: LocalizedText; value: number }>,
): HtmlElement<Msg, "span"> => {
  const unit = html.span
    .class("text-foreground ms-1 font-sans text-sm")
    .children(messages.text("unit"));
  return html.span
    .class("bg-card flex flex-col rounded-lg border px-4 py-3")
    .children(
      html.span.class("text-muted-foreground text-xs font-bold").children(label),
      html.span
        .class("font-display text-primary text-3xl tabular-nums")
        .children(formatNumber(value), unit),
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
      html.a
        .class(buttonVariants({ variant: "outline" }), "rounded-full font-bold")
        .attrs({ href, target: "_blank", rel: "noreferrer" })
        .children(messages.text("openOriginal")),
    ),
    Option.toArray,
  );

const summary = <Msg>(html: Html.H<Msg>, song: SongDetail): HtmlElement<Msg, "div"> =>
  html.div
    .class("flex flex-col items-start gap-3")
    .children(
      html.span.class("text-comment-cyan text-sm font-bold").children(messages.text("songKicker")),
      html.h1
        .class("font-display text-3xl leading-snug sm:text-4xl")
        .children(verbatim(song.title)),
      aliasLine(html, song.aliases),
      original(html, song.url),
    );

/** @stability experimental */
export const SongHeader = <Msg>(
  html: Html.H<Msg>,
  song: SongDetail,
): HtmlElement<Msg, "header"> => {
  const counters = html.div
    .class("flex shrink-0 gap-3")
    .children(
      counter(html, { label: messages.text("usedMedleys"), value: song.direct.length }),
      counter(html, { label: messages.text("viaQuote"), value: song.indirect.length }),
    );
  return html.header
    .class(
      "bg-screen flex flex-col gap-6 rounded-xl border p-6 sm:flex-row sm:items-end sm:justify-between",
    )
    .children(summary(html, song), counters);
};
