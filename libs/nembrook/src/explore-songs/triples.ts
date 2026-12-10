import { Array as Arr, Option, Record as Rec, pipe } from "effect";

import type { Placed, Stack } from "#/candidate/index.ts";
import { barBeat, chordAgreement, stackFit } from "#/song/index.ts";
import type { Song } from "#/song/index.ts";

import { byScore, ratioDigits, scoreDigits } from "./cores.ts";
import type { Found } from "./stacks.ts";
import { WINDOW_BARS, WINDOW_BEATS } from "./windows.ts";

/** @hime5 nembrook.triples.none */
const NONE = 0;

/** @hime5 nembrook.triples.one */
const ONE = 1;

/** @hime5 nembrook.triples.pair */
const PAIR = 2;

/** @hime5 nembrook.triples.triple */
const TRIPLE = 3;

/** @hime5 nembrook.triples.guest-chords */
const GUEST_CHORDS = 0.5;

/** @hime5 nembrook.explore-songs.triples.role */
interface Role {
  readonly found: Found;
  readonly host: Placed;
  readonly guest: Placed;
  readonly hostCore: number;
  readonly guestCore: number;
}

/** @hime5 nembrook.explore-songs.triples.trio */
interface Trio {
  readonly songs: ReadonlyMap<string, Song>;
  readonly first: Role;
  readonly second: Role;
}

const rolesOf = (found: Found): readonly Role[] =>
  pipe(
    Arr.zip(found.stack.songs, [found.hostCore, found.guestCore]),
    Arr.match({
      onEmpty: () => [],
      onNonEmpty: ([[host, hostCore], ...guests]) =>
        pipe(
          guests,
          Arr.flatMap(([guest, guestCore]) => [
            { found, host, guest, hostCore, guestCore },
            { found, host: guest, guest: host, hostCore: guestCore, guestCore: hostCore },
          ]),
        ),
    }),
  );

const relative = (role: Role): number => role.guest.shift - role.host.shift;

const songOf = (songs: ReadonlyMap<string, Song>, placed: Placed): Option.Option<Song> =>
  Option.fromNullishOr(songs.get(placed.key));

const guestsFit = ({ songs, first, second }: Trio): Option.Option<number> =>
  pipe(
    Option.all({ host: songOf(songs, first.guest), guest: songOf(songs, second.guest) }),
    Option.map(({ host, guest }) => ({
      host,
      hostBeat: barBeat({ song: host, bar: first.guestCore }),
      guest,
      guestBeat: barBeat({ song: guest, bar: second.guestCore }),
      shift: relative(second) - relative(first),
      beats: WINDOW_BEATS,
    })),
    Option.map(stackFit),
    Option.filter((fit) => fit.melodyClash === NONE),
    Option.map(chordAgreement),
  );

const middle = (shifts: readonly number[]): number =>
  Math.round((Math.max(NONE, ...shifts) + Math.min(NONE, ...shifts)) / PAIR);

const tripleOf = ({ first, second }: Trio, guestChords: number): Stack => {
  const shifts = [relative(first), relative(second)];
  const center = middle(shifts);
  const hot = ratioDigits((first.found.stack.hot + second.found.stack.hot) / PAIR);
  return {
    songs: [
      { key: first.host.key, bar: first.hostCore, shift: -center },
      { key: first.guest.key, bar: first.guestCore, shift: relative(first) - center },
      { key: second.guest.key, bar: second.guestCore, shift: relative(second) - center },
    ],
    bars: WINDOW_BARS,
    clash: NONE,
    chordAgree: ratioDigits(
      (first.found.stack.chordAgree + second.found.stack.chordAgree + guestChords) / TRIPLE,
    ),
    chords: first.host.key,
    hot,
    hotEach: [hot],
    score: scoreDigits(
      (first.found.stack.score + second.found.stack.score) / PAIR + GUEST_CHORDS * guestChords,
    ),
  };
};

const trioOf = (trio: Trio): Option.Option<Stack> => {
  if (
    trio.first.guest.key === trio.second.guest.key ||
    trio.first.hostCore !== trio.second.hostCore
  ) {
    return Option.none();
  }
  return pipe(
    guestsFit(trio),
    Option.map((guestChords) => tripleOf(trio, guestChords)),
  );
};

const triosOf = (songs: ReadonlyMap<string, Song>, roles: readonly Role[]): readonly Stack[] =>
  pipe(
    roles,
    Arr.flatMap((first, index) =>
      pipe(
        roles,
        Arr.drop(index + ONE),
        Arr.map((second) => trioOf({ songs, first, second })),
        Arr.getSomes,
      ),
    ),
  );

/** @hime5 nembrook.explore-songs.triples.searched */
export interface Searched {
  readonly songs: readonly Song[];
  readonly found: readonly Found[];
}

export const triplesOf = ({ songs, found }: Searched): readonly Stack[] => {
  const byKey = new Map(
    pipe(
      songs,
      Arr.map((song) => [song.key, song] as const),
    ),
  );
  return pipe(
    found,
    Arr.filter((item) => item.stack.clash === NONE),
    Arr.flatMap(rolesOf),
    Arr.groupBy((role) => role.host.key),
    Rec.values,
    Arr.flatMap((roles) => triosOf(byKey, roles)),
    Arr.sortBy(byScore<Stack>()),
  );
};
