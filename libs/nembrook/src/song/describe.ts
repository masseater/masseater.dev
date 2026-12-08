import { Array as Arr, Option, String as Str, pipe } from "effect";

import { prepare } from "./song.ts";
import type { Song, SongData } from "./song.ts";

/** @hime5 nembrook.describe.sung */
const SUNG = 0.3;

/** @hime5 nembrook.describe.first */
const FIRST = 0;

/** @hime5 nembrook.describe.niconico */
const NICONICO = "sm";

/** @hime5 nembrook.describe.modes */
const MODES: Readonly<Record<string, string>> = { minor: " マイナー", major: " メジャー" };

/** @hime5 nembrook.describe.moves */
const MOVES = [
  "同じコード",
  "半音上",
  "全音上",
  "短 3 度上",
  "長 3 度上",
  "4 度上",
  "増 4 度",
  "5 度上",
  "長 3 度下",
  "短 3 度下",
  "全音下",
  "半音下",
] as const;

/** @hime5 nembrook.describe.prepared */
const prepared = new WeakMap<SongData, Song>();

export const preparedOf = (data: SongData): Song => prepared.getOrInsertComputed(data, prepare);

export const sourceUrl = ({ id }: Pick<SongData, "id">): string => {
  if (pipe(id, Str.startsWith(NICONICO))) {
    return `https://www.nicovideo.jp/watch/${id}`;
  }
  return `https://www.youtube.com/watch?v=${id}`;
};

export const keyName = ({ tonic, mode }: Pick<SongData, "mode" | "tonic">): string =>
  `${pipe(tonic, Str.replace("b", "♭"), Str.replace("#", "♯"))}${MODES[mode] ?? ""}`;

export const chordMoveName = (move: number): string => MOVES[move] ?? "";

export const firstSungBar = ({ vocal }: Pick<SongData, "vocal">): number =>
  pipe(
    vocal,
    Arr.findFirstIndex((share) => share > SUNG),
    Option.getOrElse(() => FIRST),
  );
