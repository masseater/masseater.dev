import { Array as Arr, pipe } from "effect";

import { barSeconds, firstSungBar } from "#/entities/song/index.ts";
import type { Library, Song } from "#/entities/song/index.ts";
import { clock } from "#/shared/lib/format.ts";

const lineOf = (library: Library, song: Song): string => {
  const hot = pipe(
    library.hot(song.key),
    Arr.map((part) => `${clock(barSeconds({ song, bar: part.bar }))} から ${part.bars} 小節`),
    Arr.join("、"),
  );
  const sung = clock(barSeconds({ song, bar: firstSungBar(song) }));
  return `${song.key} | ${song.title} | 長さ ${clock(song.duration)} | 歌い出し ${sung} | 熱い所 ${hot}`;
};

/** @stability experimental */
export const promptOf = ({ text, library }: Readonly<{ text: string; library: Library }>): string =>
  pipe(
    [
      "メドレーのつなぎの案を、曲と時刻に直してください。",
      "曲の一覧（key | 題名 | 長さ | 歌い出し | 聴き手の再生が集まる所）:",
      pipe(
        library.songs,
        Arr.map((song) => lineOf(library, song)),
        Arr.join("\n"),
      ),
      "",
      `案: ${text}`,
      "",
      '答えは JSON だけにしてください。重ねる案は {"kind":"stack","parts":[{"key":"…","time":"m:ss"},…]}、ある曲から次の曲へつなぐ案は {"kind":"join","parts":[{"key":"出る曲","time":"出る時刻"},{"key":"入る曲","time":"入る時刻"}]}。時刻は原曲の中の位置です。サビは熱い所、イントロは歌い出しより前と読んでください。一覧にない曲が含まれるときは {"kind":"text"}。',
    ],
    Arr.join("\n"),
  );
