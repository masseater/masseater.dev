import { BEATS_PER_BAR, barBeat, stackFit } from "#/song/index.ts";
import { reach } from "#/tally.ts";

import type { Core } from "./cores.ts";
import type { Pairing, Subject } from "./subject.ts";
import { WINDOW_BARS, contiguous } from "./windows.ts";

/** @hime5 nembrook.grow.none */
const NONE = 0;

/** @hime5 nembrook.grow.one */
const ONE = 1;

/** @hime5 nembrook.grow.longest */
const LONGEST = 16;

/** @hime5 nembrook.grow.agreeing */
const AGREEING = 0.5;

/** @hime5 nembrook.grow.sung */
const SUNG = 0.3;

/** @hime5 nembrook.explore-songs.grow.grown */
export interface Grown {
  readonly hostBar: number;
  readonly guestBar: number;
  readonly bars: number;
}

/** @hime5 nembrook.explore-songs.grow.seed */
export interface Seed {
  readonly pairing: Pairing;
  readonly core: Core;
}

/** @hime5 nembrook.explore-songs.grow.step */
interface Step extends Seed {
  readonly offset: number;
}

const inside = (subject: Subject, bar: number): boolean =>
  bar >= NONE && bar < subject.song.bars.length;

const vocalAt = (subject: Subject, bar: number): number => subject.song.vocal[bar] ?? NONE;

const barFits = ({ pairing, core, offset }: Step): boolean => {
  const { host, guest } = pairing;
  const fit = stackFit({
    host: host.song,
    hostBeat: barBeat({ song: host.song, bar: core.hostBar + offset }),
    guest: guest.song,
    guestBeat: barBeat({ song: guest.song, bar: core.guestBar + offset }),
    shift: core.shift,
    beats: BEATS_PER_BAR,
  });
  return (
    fit.melodyClash === NONE &&
    fit.chordBeats > NONE &&
    (fit.sameChords + fit.nearChords) / fit.chordBeats >= AGREEING &&
    vocalAt(host, core.hostBar + offset) + vocalAt(guest, core.guestBar + offset) > SUNG
  );
};

const reaches = (step: Step, from: number): boolean => {
  const { pairing, core, offset } = step;
  const first = Math.min(from, offset);
  const last = Math.max(from, offset);
  return (
    inside(pairing.host, core.hostBar + offset) &&
    inside(pairing.guest, core.guestBar + offset) &&
    contiguous({ song: pairing.host.song, from: core.hostBar + first, to: core.hostBar + last }) &&
    contiguous({
      song: pairing.guest.song,
      from: core.guestBar + first,
      to: core.guestBar + last,
    }) &&
    barFits(step)
  );
};

export const grown = ({ pairing, core }: Seed): Grown => {
  const forward = reach(LONGEST - WINDOW_BARS)((added) =>
    reaches({ pairing, core, offset: WINDOW_BARS + added }, NONE),
  );
  const backward = reach(LONGEST - WINDOW_BARS - forward)((added) =>
    reaches({ pairing, core, offset: -added - ONE }, -added),
  );
  return {
    hostBar: core.hostBar - backward,
    guestBar: core.guestBar - backward,
    bars: WINDOW_BARS + forward + backward,
  };
};
