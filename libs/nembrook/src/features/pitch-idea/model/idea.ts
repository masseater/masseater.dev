import { Array as Arr, Option, Order, pipe } from "effect";

import type { IdeaDraft } from "#/entities/project/index.ts";
import {
  BEATS_PER_BAR,
  barBeat,
  barNear,
  bestJoin,
  bestStack,
  chordAgreement,
  clashOf,
  entering,
  leaving,
} from "#/entities/song/index.ts";
import type { Library, ShiftedFit, Spot } from "#/entities/song/index.ts";
import { ratio, rounded } from "#/shared/lib/tally.ts";

import type { Answer } from "./answer.ts";

const NONE = 0;
const FIRST = 0;
const FIRST_GUEST = 1;
const HALF = 2;
const BARS = 4;
const DIGITS = 2;
const PAIR = 2;

const total = (values: readonly number[]): number => {
  let all = NONE;
  for (const value of values) {
    all += value;
  }
  return all;
};

const spotsOf = (answer: Answer, library: Library): readonly Spot[] =>
  pipe(
    answer.parts,
    Arr.map(({ key, seconds }) =>
      pipe(
        library.lookup(key),
        Option.map((song) => ({ song, bar: barNear({ song, seconds }) })),
      ),
    ),
    Arr.getSomes,
  );

const fitOf = (host: Spot, guest: Spot): ShiftedFit =>
  bestStack({
    host: host.song,
    hostBeat: barBeat(host),
    guest: guest.song,
    guestBeat: barBeat(guest),
    beats: BARS * BEATS_PER_BAR,
  });

const stacked = (text: string, host: Spot, guests: readonly Spot[]): IdeaDraft => {
  const fits = pipe(
    guests,
    Arr.map((guest) => fitOf(host, guest)),
  );
  const shifts = [
    NONE,
    ...pipe(
      fits,
      Arr.map((fit) => fit.shift),
    ),
  ] as const;
  const middle = Math.round((Arr.max(shifts, Order.Number) + Arr.min(shifts, Order.Number)) / HALF);
  const agreed = pipe(
    fits,
    Arr.map((fit) => chordAgreement(fit.fit)),
  );
  return {
    text,
    kind: "stack",
    songs: pipe(
      [host, ...guests],
      Arr.map(({ song, bar }, index) => ({
        key: song.key,
        bar,
        shift: (shifts[index] ?? NONE) - middle,
      })),
    ),
    bars: BARS,
    clash: total(
      pipe(
        fits,
        Arr.map((fit) => clashOf(fit.fit)),
      ),
    ),
    chordAgree: rounded(DIGITS)(ratio({ part: total(agreed), whole: agreed.length })),
    chords: host.song.key,
  };
};

const joined = (text: string, out: Spot, into: Spot): IdeaDraft => {
  const fit = bestJoin({ out: leaving(out), into: entering(into) });
  return {
    text,
    kind: "join",
    from: { key: out.song.key, bar: out.bar },
    to: { key: into.song.key, bar: into.bar },
    shift: fit.shift,
    chordMove: Option.getOrNull(fit.chordMove),
    keyFit: rounded(DIGITS)(fit.keyFit),
  };
};

/** @stability experimental */
export const ideaOf = ({
  text,
  answer,
  library,
}: Readonly<{ text: string; answer: Answer; library: Library }>): IdeaDraft => {
  const spots = spotsOf(answer, library);
  const host = Arr.head(spots);
  const guests = Arr.drop(spots, FIRST_GUEST);
  if (Option.isNone(host) || !Arr.isReadonlyArrayNonEmpty(guests)) {
    return { text, kind: "text" };
  }
  if (answer.kind === "stack") {
    return stacked(text, host.value, guests);
  }
  if (answer.kind === "join" && answer.parts.length === PAIR) {
    return joined(text, host.value, guests[FIRST]);
  }
  return { text, kind: "text" };
};
