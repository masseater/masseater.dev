import { verbatim } from "@masseater.dev/plover";
import { Cluster, Marquee, Stack, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement, MarqueeSpeed } from "@masseater.dev/plover/ui";
import { Array as Arr, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { danmakuLanes } from "#/home/danmaku.ts";
import type { Comment, CommentTone, Lane } from "#/home/danmaku.ts";

/** @hime5 med-db.danmaku.speeds */
const SPEEDS: readonly MarqueeSpeed[] = ["normal", "fast", "slow"];

/** @hime5 med-db.danmaku.copies */
const COPIES = ["first", "second"] as const;

const speedOf = (lane: number): MarqueeSpeed =>
  Option.getOrElse(Arr.get(SPEEDS, lane % SPEEDS.length), () => "normal" as const);

const toneOf = (color: CommentTone): Exclude<CommentTone, "plain"> | undefined => {
  if (color === "plain") {
    return undefined;
  }
  return color;
};

const comment = <Msg>(html: Html.H<Msg>, { key, text, color }: Comment): HtmlElement<Msg, "span"> =>
  Text(html.span, { tone: toneOf(color), size: "lg", bold: true })
    .key(key)
    .attr("translate", "no")
    .children(verbatim(text));

const comments = <Msg>(html: Html.H<Msg>, lane: readonly Comment[]): HtmlElement<Msg, "span"> =>
  Cluster(html.span, { gap: "xl", nowrap: true }).children(
    pipe(
      lane,
      Arr.map((found) => comment(html, found)),
    ),
  );

const laneOf = <Msg>(
  html: Html.H<Msg>,
  { lane, index, playing }: Readonly<{ lane: Lane; index: number; playing: boolean }>,
): HtmlElement<Msg, "div"> =>
  Marquee(html.div, { speed: speedOf(index), paused: !playing })
    .key(lane.key)
    .children(
      pipe(
        COPIES,
        Arr.map((copy) => comments(html, lane.comments).key(copy)),
      ),
    );

/** @stability experimental */
export const Danmaku = <Msg>(
  html: Html.H<Msg>,
  { songTitles, playing }: Readonly<{ songTitles: readonly string[]; playing: boolean }>,
): HtmlElement<Msg, "div"> =>
  Stack(html.div, { gap: "xl", padding: "lg" })
    .attr("aria-hidden", "true")
    .children(
      pipe(
        danmakuLanes(songTitles),
        Arr.map((lane, index) => laneOf(html, { lane, index, playing })),
      ),
    );
