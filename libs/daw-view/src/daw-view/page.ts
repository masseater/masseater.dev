import { Array as Arr, pipe } from "effect";

import { make, withAttributes } from "#/dom.ts";

import { messages } from "./messages.ts";

const div = make("div");
const span = make("span");
const canvas = make("canvas");

/** @hime5 daw-view.page.wave-size */
const WAVE_SIZE = { width: "1600", height: "240" } as const;

/** @hime5 daw-view.page.spectrum-size */
const SPECTRUM_SIZE = { width: "1600", height: "112" } as const;

/** @hime5 daw-view.page.class */
const CLASS = {
  title:
    "m-0 font-display text-[clamp(2.625rem,1rem_+_9vw,6.5rem)] leading-[0.92] font-extrabold tracking-[-0.045em]",
  cursor: "ms-[0.12em] inline-block h-[0.09em] w-[0.62em] bg-hot align-[0.05em]",
  facts: "my-3.5 flex flex-wrap gap-x-[18px] gap-y-1.5 text-[13px] text-dim",
  transport: "sticky top-0 z-20 bg-paper pt-2.5",
  row: "flex min-w-0 items-center gap-3.5 max-sm:gap-2.5",
  play: "daw-play grid size-[52px] flex-none cursor-pointer place-items-center rounded-full border-0 bg-hot text-white transition-transform duration-100 active:scale-[0.94] motion-reduce:transition-none",
  icon: "daw-icon block size-[22px] bg-current",
  time: "flex-none text-[22px] leading-[1.1] tracking-[-0.02em] tabular-nums max-sm:text-[19px]",
  total: "text-[13px] text-dim",
  position: "min-w-[4.6em] flex-none text-[13px] text-dim tabular-nums",
  section: "ms-auto min-w-0 truncate text-end text-[13px] text-dim",
  progress: "daw-progress mt-2.5",
  deck: "mt-4 overflow-hidden rounded-[14px] border border-line bg-card p-3",
  wave: "block h-[120px] w-full cursor-pointer touch-manipulation rounded-lg",
  spectrum: "mt-2.5 block h-14 w-full rounded-lg",
} as const;

/** @hime5 daw-view.page.heading */
export interface Heading {
  readonly title: string;
  readonly facts: readonly string[];
}

/** @hime5 daw-view.page.header */
export interface Header {
  readonly node: HTMLElement;
  readonly play: HTMLElement;
  readonly clock: HTMLElement;
  readonly total: HTMLElement;
  readonly position: HTMLElement;
  readonly section: HTMLElement;
  readonly progress: HTMLElement;
}

/** @hime5 daw-view.page.deck */
export interface Deck {
  readonly node: HTMLElement;
  readonly wave: HTMLCanvasElement;
  readonly spectrum: HTMLCanvasElement;
}

const titleOf = ({ title, facts }: Heading): readonly HTMLElement[] => [
  withAttributes({ "aria-hidden": "true" })(
    make("p")(CLASS.title, [title, make("i")(CLASS.cursor)]),
  ),
  div(
    CLASS.facts,
    pipe(
      facts,
      Arr.map((fact) => span("", [fact])),
    ),
  ),
];

const playButton = (): HTMLElement =>
  pipe(
    make("button")(CLASS.play, [span(CLASS.icon)]),
    withAttributes({ type: "button", "aria-label": messages.text("play"), "data-state": "paused" }),
  );

const timeOf = (clock: HTMLElement, total: HTMLElement): HTMLElement =>
  div(CLASS.time, [clock, " ", make("small")(CLASS.total, ["/ ", total])]);

export const headerOf = (heading: Heading): Header => {
  const play = playButton();
  const clock = span("", ["0:00"]);
  const total = span("", ["0:00"]);
  const position = withAttributes({ title: messages.text("position") })(
    div(CLASS.position, ["1.1.1"]),
  );
  const section = div(CLASS.section);
  const progress = withAttributes({ max: "1", value: "0", "aria-label": messages.text("loading") })(
    make("progress")(CLASS.progress),
  );
  const row = div(CLASS.row, [play, timeOf(clock, total), position, section]);
  const node = div("", [...titleOf(heading), div(CLASS.transport, [row, progress])]);
  return { node, play, clock, total, position, section, progress };
};

export const deckOf = (): Deck => {
  const wave = withAttributes({ ...WAVE_SIZE, role: "img", "aria-label": messages.text("wave") })(
    canvas(CLASS.wave),
  );
  const spectrum = withAttributes({ ...SPECTRUM_SIZE, "aria-hidden": "true" })(
    canvas(CLASS.spectrum),
  );
  return { node: div(CLASS.deck, [wave, spectrum]), wave, spectrum };
};
