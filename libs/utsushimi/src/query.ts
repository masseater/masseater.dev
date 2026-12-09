import { Array as Arr, Option, Record as Rec, Schema, String as Str, pipe } from "effect";

import { KEPT_QUERY } from "#/config/index.ts";
import { LIVE_MODES } from "#/drive-avatar/index.ts";
import type { Mode } from "#/drive-avatar/index.ts";
import type { Table } from "#/keep-settings/index.ts";
import { EYE_TUNE_TABLE, PARAM_TABLE, TUNE_TABLE } from "#/rig/index.ts";
import { VOWELS } from "#/vowels.ts";
import type { Vowel } from "#/vowels.ts";

/** @hime5 utsushimi.query.viewer-query */
export interface ViewerQuery {
  readonly model: string;
  readonly assets: string;
  readonly mode: Mode;
  readonly sim: Option.Option<number>;
  readonly direction: Option.Option<number>;
  readonly expression: Option.Option<string>;
  readonly vowel: Option.Option<Vowel>;
  readonly showHair: boolean;
  readonly pointer: Option.Option<readonly [number, number]>;
  readonly talkDemo: boolean;
  readonly lipDemo: boolean;
  readonly mic: boolean;
  readonly params: Readonly<Record<string, number>>;
  readonly tune: Readonly<Record<string, number>>;
  readonly eye: Readonly<Record<string, number>>;
  readonly set: Table;
  readonly bg: Option.Option<string>;
  readonly pure: boolean;
  readonly open: readonly string[];
  readonly kept: Readonly<Record<string, string>>;
  readonly fixedView: boolean;
  readonly view: {
    readonly cx: Option.Option<number>;
    readonly cy: Option.Option<number>;
    readonly zoom: Option.Option<number>;
  };
}

/** @hime5 utsushimi.query.default */
const DEFAULT = { model: "kurage02", assets: "/", mode: "mouse" } as const;
/** @hime5 utsushimi.query.set-schema */
const SetSchema = Schema.fromJsonString(Schema.Record(Schema.String, Schema.Unknown));

/** @hime5 utsushimi.query.unsafe-name */
const UNSAFE_NAME = /[^\w-]/gu;

/** @hime5 utsushimi.query.pointer-rest */
const POINTER_REST = 0;

const textOf = (query: URLSearchParams, key: string): Option.Option<string> =>
  Option.fromNullishOr(query.get(key));

const setOf = (query: URLSearchParams): Table =>
  pipe(
    textOf(query, "set"),
    Option.flatMap(Schema.decodeUnknownOption(SetSchema)),
    Option.getOrElse((): Table => ({})),
  );

const keptOf = (query: URLSearchParams): Readonly<Record<string, string>> =>
  pipe(
    KEPT_QUERY,
    Arr.flatMap((key) =>
      textOf(query, key).pipe(
        Option.map((value) => [key, value] as const),
        Arr.fromOption,
      ),
    ),
    Rec.fromEntries,
  );
const filled = (query: URLSearchParams, key: string): Option.Option<string> =>
  pipe(textOf(query, key), Option.filter(Str.isNonEmpty));

const numberOf = (query: URLSearchParams, key: string): Option.Option<number> =>
  Option.map(textOf(query, key), Number);

const filledNumber = (query: URLSearchParams, key: string): Option.Option<number> =>
  Option.map(filled(query, key), Number);

const overridesOf = (query: URLSearchParams, keys: readonly string[]): Record<string, number> =>
  pipe(
    keys,
    Arr.map((key) => Option.map(numberOf(query, key), (value) => [key, value] as const)),
    Arr.getSomes,
    Rec.fromEntries,
  );

const modeOf = (query: URLSearchParams): Mode =>
  pipe(
    filled(query, "mode"),
    Option.flatMap((mode) => Arr.findFirst(LIVE_MODES, (live) => live === mode)),
    Option.getOrElse((): Mode => DEFAULT.mode),
  );

const vowelOf = (query: URLSearchParams): Option.Option<Vowel> =>
  pipe(
    filled(query, "vowel"),
    Option.flatMap((vowel) => Arr.findFirst(VOWELS, (known) => known === vowel)),
  );

const pointerOf = (query: URLSearchParams): Option.Option<readonly [number, number]> => {
  const x = numberOf(query, "mx");
  const y = numberOf(query, "my");
  if (Option.isNone(x) && Option.isNone(y)) {
    return Option.none();
  }
  return Option.some([
    Option.getOrElse(x, () => POINTER_REST),
    Option.getOrElse(y, () => POINTER_REST),
  ]);
};

const parseQuery = (search: string): ViewerQuery => {
  const query = new URLSearchParams(search);
  return {
    model: pipe(
      filled(query, "model"),
      Option.getOrElse(() => DEFAULT.model),
      Str.replaceAll(UNSAFE_NAME, ""),
    ),
    assets: Option.getOrElse(filled(query, "assets"), () => DEFAULT.assets),
    mode: modeOf(query),
    sim: numberOf(query, "sim"),
    direction: numberOf(query, "dir"),
    expression: filled(query, "exp"),
    vowel: vowelOf(query),
    showHair: query.get("hair") !== "0",
    pointer: pointerOf(query),
    talkDemo: query.has("talkdemo"),
    lipDemo: query.has("lipdemo"),
    mic: query.has("mic"),
    params: overridesOf(query, Rec.keys(PARAM_TABLE)),
    tune: overridesOf(query, Rec.keys(TUNE_TABLE)),
    eye: overridesOf(query, Rec.keys(EYE_TUNE_TABLE)),
    set: setOf(query),
    bg: filled(query, "bg"),
    pure: query.get("ui") === "0",
    open: pipe(
      Option.getOrElse(textOf(query, "open"), () => ""),
      Str.split(","),
    ),
    kept: keptOf(query),
    fixedView: query.has("cx") || query.has("cy") || query.has("zoom"),
    view: {
      cx: filledNumber(query, "cx"),
      cy: filledNumber(query, "cy"),
      zoom: filledNumber(query, "zoom"),
    },
  };
};

/** @hime5 utsushimi.query.query */
export const Query = { parse: parseQuery };
