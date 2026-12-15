import {
  Cluster,
  DomButton,
  DomIcon,
  DomProgress,
  PlotCanvas,
  Stack,
  Sticky,
  Surface,
  Text,
  dom,
  place,
} from "@masseater.dev/plover/ui";
import { Array as Arr, pipe } from "effect";
import type { Option } from "effect";
import { Pause, Play } from "lucide";
import type { IconNode } from "lucide";

import { messages } from "./messages.ts";

/** @hime5 daw-view.page.wave-size */
const WAVE_SIZE = { width: "1600", height: "240" } as const;

/** @hime5 daw-view.page.spectrum-size */
const SPECTRUM_SIZE = { width: "1600", height: "112" } as const;

/** @hime5 daw-view.page.shown-height */
const SHOWN_HEIGHT = { wave: 120, spectrum: 56 } as const;

/** @hime5 daw-view.page.icons */
const ICONS = { true: Pause, false: Play } as const satisfies Record<string, IconNode>;

/** @hime5 daw-view.page.heading */
export interface Heading {
  readonly title: string;
  readonly facts: readonly string[];
}

/** @hime5 daw-view.page.progress-bar */
export interface ProgressBar {
  readonly node: HTMLElement;
  readonly show: (share: Option.Option<number>) => void;
}

/** @hime5 daw-view.page.header */
export interface Header {
  readonly node: HTMLElement;
  readonly play: HTMLButtonElement;
  readonly clock: HTMLElement;
  readonly total: HTMLElement;
  readonly position: HTMLElement;
  readonly section: HTMLElement;
  readonly progress: ProgressBar;
}

/** @hime5 daw-view.page.deck */
export interface Deck {
  readonly node: HTMLElement;
  readonly wave: HTMLCanvasElement;
  readonly spectrum: HTMLCanvasElement;
}

const titleOf = ({ title, facts }: Heading): readonly HTMLElement[] => [
  Text(dom("p"), { display: true, size: "xl", bold: true })
    .attrs({ "aria-hidden": "true" })
    .children(title),
  Cluster(dom("div"), { gap: "md" }).children(
    ...pipe(
      facts,
      Arr.map((fact) => Text(dom("span"), { size: "sm", quiet: true }).children(fact)),
    ),
  ),
];

export const showPlaying = (play: HTMLButtonElement, playing: boolean): void => {
  const state = `${playing}` as const;
  if (play.dataset["playing"] !== state) {
    play.dataset["playing"] = state;
    play.replaceChildren(DomIcon(ICONS[state], { size: "md" }));
  }
};

const playButton = (): HTMLButtonElement => {
  const play = DomButton({ label: messages.text("play"), size: "icon", round: true }).node;
  showPlaying(play, true);
  showPlaying(play, false);
  return play;
};

const timeOf = (clock: HTMLElement, total: HTMLElement): HTMLElement =>
  Text(dom("div"), { size: "lg", numeric: true }).children(
    clock,
    " ",
    Text(dom("small"), { size: "sm", quiet: true }).children("/ ", total),
  );

const barOf = (row: HTMLElement, progress: ProgressBar): HTMLElement => {
  const card = Stack(Surface(dom("div"), { padding: "sm" }), { gap: "sm" });
  return Sticky(card, { offset: "none" }).children(row, progress.node);
};

type Readings = Pick<Header, "play" | "clock" | "total" | "position" | "section">;

const rowOf = ({ play, clock, total, position, section }: Readings): HTMLElement => {
  const lead = Cluster(dom("div"), { gap: "md", align: "center", nowrap: true }).children(
    play,
    timeOf(clock, total),
    position,
  );
  return Cluster(dom("div"), {
    gap: "md",
    align: "center",
    justify: "between",
    nowrap: true,
  }).children(lead, section);
};

const readings = (): Readings => ({
  play: playButton(),
  clock: dom("span").children("0:00"),
  total: dom("span").children("0:00"),
  position: Text(dom("div"), { size: "sm", quiet: true, numeric: true })
    .attrs({ title: messages.text("position") })
    .children("1.1.1"),
  section: Text(dom("div"), { size: "sm", quiet: true, truncate: true, align: "end" }).node,
});

export const headerOf = (heading: Heading): Header => {
  const shown = readings();
  const progress = DomProgress({ label: messages.text("loading"), thin: true });
  const bar = barOf(rowOf(shown), progress);
  const node = Stack(dom("div"), { gap: "sm" }).children(...titleOf(heading), bar);
  return { ...shown, node, progress };
};

const canvasOf = (
  size: Readonly<{ width: string; height: string }>,
  height: number,
): HTMLCanvasElement => {
  const canvas = PlotCanvas(dom("canvas")).attrs(size).node;
  place(canvas, { blockSize: height });
  return canvas;
};

export const deckOf = (): Deck => {
  const wave = canvasOf(WAVE_SIZE, SHOWN_HEIGHT.wave);
  wave.setAttribute("role", "img");
  wave.setAttribute("aria-label", messages.text("wave"));
  const spectrum = canvasOf(SPECTRUM_SIZE, SHOWN_HEIGHT.spectrum);
  spectrum.setAttribute("aria-hidden", "true");
  const node = Stack(Surface(dom("div"), { padding: "sm" }), { gap: "sm" }).children(
    wave,
    spectrum,
  );
  return { node, wave, spectrum };
};
