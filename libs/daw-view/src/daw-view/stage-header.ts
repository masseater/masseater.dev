import { pressToggle } from "@masseater.dev/plover/ui";
import { clock } from "@r_masseater/quinvaro";
import { Array as Arr, Option, pipe } from "effect";

import { barSeconds, barBeat } from "#/song/index.ts";
import type { Structure } from "#/song/index.ts";

import { messages } from "./messages.ts";
import { showPlaying } from "./page.ts";
import type { Shell } from "./shell.ts";
import { mark, say } from "./stage-text.ts";

/** @hime5 daw-view.stage-header.just-before */
const JUST_BEFORE = 1e-6;

const sectionAt = (structure: Structure, time: number): string =>
  pipe(
    structure.marks,
    Arr.findLast((item) => item.bar <= time / barSeconds(structure)),
    Option.match({ onNone: () => "", onSome: (item) => item.label }),
  );

const labelOf = ({ structure, model }: Shell, time: number): string => {
  const { phase } = model.read();
  if (phase.status === "loading") {
    return phase.label;
  }
  if (phase.status === "failed") {
    return messages.text("failed", { reason: phase.message });
  }
  return sectionAt(structure, time);
};

const playLabel = (active: boolean): string => {
  if (active) {
    return messages.text("pause");
  }
  return messages.text("play");
};

const paintPlay = ({ parts, transport, model }: Shell): void => {
  const { play } = parts.header;
  const waiting = transport.waiting() && model.read().phase.status === "loading";
  const active = transport.playing() || waiting;
  showPlaying(play, active);
  mark(play)("aria-label", playLabel(active));
  play.toggleAttribute("data-pulse", waiting);
  pressToggle(parts.tracks.follow, model.read().follow);
};

const paintProgress = ({ parts, model }: Shell): void => {
  const { phase } = model.read();
  const { header } = parts;
  if (phase.status === "loading") {
    header.progress.show(Option.some(phase.share));
  } else {
    header.progress.show(Option.none());
  }
  if (phase.status === "ready") {
    say(header.total)(clock(phase.seconds));
  }
};

export const paintHeader =
  (shell: Shell) =>
  (time: number): void => {
    const { header } = shell.parts;
    const end = shell.structure.bars * barSeconds(shell.structure) - JUST_BEFORE;
    say(header.clock)(clock(time));
    say(header.position)(barBeat(shell.structure)(Math.min(time, end)));
    say(header.section)(labelOf(shell, time));
    paintPlay(shell);
    paintProgress(shell);
  };
