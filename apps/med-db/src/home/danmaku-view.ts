import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import { Array as Arr, Boolean as Bool, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { danmakuLanes } from "#/home/danmaku.ts";
import type { Comment, Lane } from "#/home/danmaku.ts";

/** @hime5 med-db.danmaku.speeds */
const SPEEDS: readonly string[] = [
  "motion-safe:animate-danmaku",
  "motion-safe:animate-danmaku-fast",
  "motion-safe:animate-danmaku-slow",
];

/** @hime5 med-db.danmaku.copies */
const COPIES = ["first", "second"] as const;

const speedOf = (lane: number): string =>
  Option.getOrElse(Arr.get(SPEEDS, lane % SPEEDS.length), () => "motion-safe:animate-danmaku");

const pausedClass = (playing: boolean): string =>
  Bool.match(playing, { onTrue: () => "", onFalse: () => "animation-paused" });

const comment = <Msg>(html: Html.H<Msg>, { key, text, color }: Comment): HtmlElement<Msg, "span"> =>
  html.span
    .key(key)
    .class("text-shadow-comment text-lg font-bold whitespace-nowrap sm:text-2xl", color)
    .attr("translate", "no")
    .children(verbatim(text));

const comments = <Msg>(html: Html.H<Msg>, lane: readonly Comment[]): HtmlElement<Msg, "span"> => {
  const shown = pipe(
    lane,
    Arr.map((found) => comment(html, found)),
  );
  return html.span.class("flex gap-16 pe-16").children(shown);
};

const laneOf = <Msg>(
  html: Html.H<Msg>,
  { lane, index, playing }: Readonly<{ lane: Lane; index: number; playing: boolean }>,
): HtmlElement<Msg, "div"> => {
  const copies = pipe(
    COPIES,
    Arr.map((copy) => comments(html, lane.comments).key(copy)),
  );
  return html.div
    .key(lane.key)
    .class("flex w-max", speedOf(index), pausedClass(playing))
    .children(copies);
};

/** @stability experimental */
export const Danmaku = <Msg>(
  html: Html.H<Msg>,
  { songTitles, playing }: Readonly<{ songTitles: readonly string[]; playing: boolean }>,
): HtmlElement<Msg, "div"> => {
  const lanes = pipe(
    danmakuLanes(songTitles),
    Arr.map((lane, index) => laneOf(html, { lane, index, playing })),
  );
  return html.div
    .class("absolute inset-0 flex flex-col justify-around overflow-hidden py-6 opacity-80")
    .attr("aria-hidden", "true")
    .children(lanes);
};
