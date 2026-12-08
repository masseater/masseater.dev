import { Array as Arr, Option, pipe, Number as Num } from "effect";

import { rollScaleOf } from "#/daw-view/layout.ts";
import { pageTarget } from "#/daw-view/metrics.ts";
import { keyboardWidth } from "#/daw-view/roll-layout.ts";
import type { Scroller } from "#/scroller.ts";
import { STEPS_PER_BAR, barSeconds, totalBars, hertz, level, firstFrom } from "#/song/index.ts";
import type { Automation, Track } from "#/song/index.ts";

import type { Shell } from "./shell.ts";
import { mark, say } from "./stage-text.ts";

/** @hime5 daw-view.stage-heads.none */
const NONE = 0;

/** @hime5 daw-view.stage-heads.one */
const ONE = 1;

/** @hime5 daw-view.stage-heads.shift-decimals */
const SHIFT_DECIMALS = 2;

/** @hime5 daw-view.stage-heads.just-after */
const JUST_AFTER = 1e-4;

/** @hime5 daw-view.stage-heads.flash */
const FLASH = 0.09;

const turn = (scroller: Scroller, target: Option.Option<number>): void => {
  if (Option.isSome(target)) {
    scroller.moveTo(target.value);
  }
};

const limitOf = ({ node }: Scroller): number => node.scrollWidth - node.clientWidth;

export const follow =
  ({ scrollers, structure, model }: Shell) =>
  (time: number): void => {
    const current = model.read();
    const page = { bar: time / barSeconds(structure), bars: totalBars(structure) };
    const { width } = current.metrics.roll;
    if (current.follow) {
      turn(
        scrollers.arrange,
        pageTarget({
          ...page,
          scale: current.scale,
          width: current.metrics.arrange.width,
          limit: limitOf(scrollers.arrange),
        }),
      );
      turn(
        scrollers.roll,
        pageTarget({
          ...page,
          scale: rollScaleOf(current),
          width: width - keyboardWidth(width),
          limit: limitOf(scrollers.roll),
        }),
      );
    }
  };

const flashes = (track: Track, time: number): boolean =>
  pipe(
    Arr.get(track.events, firstFrom(time + JUST_AFTER)(track.events) - ONE),
    Option.exists((event) => time - event.start < FLASH),
  );

const valueAt = (automation: Automation, step: number): string => {
  const index = Num.clamp(step, { minimum: NONE, maximum: automation.values.length - ONE });
  const value = automation.values[index] ?? NONE;
  if (automation.unit === "Hz") {
    return hertz(value);
  }
  return level(value);
};

export const paintHeads =
  ({ parts, structure, model, transport }: Shell) =>
  (time: number): void => {
    const { session, scale } = model.read();
    const { heads, playhead } = parts.tracks;
    const bars = time / barSeconds(structure);
    playhead.style.transform = `translateX(${(bars * scale).toFixed(SHIFT_DECIMALS)}px)`;
    const buttons = [...heads.querySelectorAll<HTMLElement>("button[data-track]")];
    for (const [track, button] of Arr.zip(session.tracks, buttons)) {
      mark(button)(
        "data-lit",
        String(transport.playing() && track.audible && flashes(track, time)),
      );
    }
    const values = [...heads.querySelectorAll<HTMLElement>("[data-automation] > span:last-child")];
    for (const [lane, value] of Arr.zip(session.lanes, values)) {
      say(value)(valueAt(lane.automation, Math.round(bars * STEPS_PER_BAR)));
    }
  };
