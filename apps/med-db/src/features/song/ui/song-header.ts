import type { HtmlElement } from "@masseater.dev/effect-ui";
import { buttonVariants } from "@r_masseater/react-ui/button-variants";
import { Array as Arr, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import type { SongDetail } from "#/shared/catalog-views/index.ts";

/** @hime5 med-db.song-header.kicker */
const KICKER = "♪ 曲";

/** @hime5 med-db.song-header.open-original */
const OPEN_ORIGINAL = "原曲を開く ↗";

/** @hime5 med-db.song-header.unit */
const UNIT = "本";

const counter = <Msg>(
  html: Html.H<Msg>,
  { label, value }: Readonly<{ label: string; value: number }>,
): HtmlElement<Msg, "span"> => {
  const unit = html.span.class("text-foreground ml-1 font-sans text-sm").children(UNIT);
  return html.span
    .class("bg-card flex flex-col rounded-lg border px-4 py-3")
    .children(
      html.span.class("text-muted-foreground text-xs font-bold").children(label),
      html.span
        .class("font-display text-primary text-3xl tabular-nums")
        .children(value.toString(), unit),
    );
};

const aliasLine = <Msg>(
  html: Html.H<Msg>,
  aliases: readonly string[],
): readonly HtmlElement<Msg, "p">[] =>
  pipe(
    Option.liftPredicate(aliases, Arr.isReadonlyArrayNonEmpty),
    Option.map((shown) => `別表記: ${Arr.join(shown, "、")}`),
    Option.map((text) => html.p.class("text-muted-foreground text-sm").children(text)),
    Option.toArray,
  );

const original = <Msg>(html: Html.H<Msg>, url: string | null): readonly HtmlElement<Msg, "a">[] =>
  pipe(
    Option.fromNullOr(url),
    Option.map((href) =>
      html.a
        .class(buttonVariants({ variant: "outline" }), "rounded-full font-bold")
        .attrs({ href, target: "_blank", rel: "noreferrer" })
        .children(OPEN_ORIGINAL),
    ),
    Option.toArray,
  );

const summary = <Msg>(html: Html.H<Msg>, song: SongDetail): HtmlElement<Msg, "div"> =>
  html.div
    .class("flex flex-col items-start gap-3")
    .children(
      html.span.class("text-comment-cyan text-sm font-bold").children(KICKER),
      html.h1.class("font-display text-3xl leading-snug sm:text-4xl").children(song.title),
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
      counter(html, { label: "使われたメドレー", value: song.direct.length }),
      counter(html, { label: "引用経由", value: song.indirect.length }),
    );
  return html.header
    .class(
      "bg-screen flex flex-col gap-6 rounded-xl border p-6 sm:flex-row sm:items-end sm:justify-between",
    )
    .children(summary(html, song), counters);
};
