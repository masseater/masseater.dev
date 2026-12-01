import { Array as Arr, Option, Record as Rec, String as Str, pipe } from "effect";

export type Fact = Readonly<{ name: string; value: string }>;

export type SongSource = Readonly<{
  note: Option.Option<string>;
  artist: Option.Option<string>;
  genre: Option.Option<string>;
  facts: readonly Fact[];
}>;

const ORIGIN_PREFIX = "出典: ";
const START = 0;
const SLASH = " / ";
const OPEN = "『";
const CLOSE = "』";

const NAME_ORIGIN = "出典";
const NAME_KIND = "出典の種類";
const NAME_WORK = "作品";
const NAME_SECTION = "区分";
const NAME_CREATOR = "作者";
const NAME_REMARK = "備考";
const NAME_ARTIST = "アーティスト";
const NAME_GENRE = "ジャンル";

const fact = (name: string, value: string): readonly Fact[] =>
  pipe(
    Option.liftPredicate(Str.trim(value), Str.isNonEmpty),
    Option.map((text): Fact => ({ name, value: text })),
    Option.toArray,
  );

const factOf = (name: string, value: Option.Option<string>): readonly Fact[] =>
  Option.match(value, { onNone: () => [], onSome: (text) => fact(name, text) });

const splitCreator = (text: string): readonly [string, string] =>
  pipe(
    Str.lastIndexOf(SLASH)(text),
    Option.match({
      onNone: (): readonly [string, string] => [text, ""],
      onSome: (at): readonly [string, string] => [
        Str.slice(START, at)(text),
        Str.slice(at + SLASH.length)(text),
      ],
    }),
  );

const quoted = (body: string): Option.Option<readonly [string, string, string]> =>
  Option.gen(function* quotedParts() {
    const open = yield* Str.indexOf(OPEN)(body);
    const close = yield* Str.indexOf(CLOSE)(body);
    yield* Option.liftPredicate(close, (at) => at > open);
    return [
      Str.slice(START, open)(body),
      Str.slice(open + OPEN.length, close)(body),
      Str.slice(close + CLOSE.length)(body),
    ] as const;
  });

const originFacts = (line: string): readonly Fact[] => {
  const [body, creator] = splitCreator(Str.slice(ORIGIN_PREFIX.length)(line));
  return pipe(
    quoted(body),
    Option.match({
      onNone: () => [...fact(NAME_ORIGIN, body), ...fact(NAME_CREATOR, creator)],
      onSome: ([kind, work, section]) => [
        ...fact(NAME_KIND, kind),
        ...fact(NAME_WORK, work),
        ...fact(NAME_SECTION, section),
        ...fact(NAME_CREATOR, creator),
      ],
    }),
  );
};

const remarkOf = (lines: readonly string[]): readonly Fact[] =>
  fact(NAME_REMARK, pipe(lines, Arr.map(Str.trim), Arr.filter(Str.isNonEmpty), Arr.join("\n")));

const noteFacts = (note: string): readonly Fact[] =>
  pipe(
    Str.split(note, "\n"),
    Arr.match({
      onEmpty: () => [],
      onNonEmpty: ([first, ...rest]) =>
        Option.match(Option.liftPredicate(first, Str.startsWith(ORIGIN_PREFIX)), {
          onNone: () => fact(NAME_REMARK, note),
          onSome: (line) => [...originFacts(line), ...remarkOf(rest)],
        }),
    }),
  );

const merged = (base: readonly Fact[], given: readonly Fact[]): readonly Fact[] => {
  const overridden = pipe(
    given,
    Arr.map(({ name, value }) => [name, value] as const),
    Rec.fromEntries,
  );
  const known = new Set(
    pipe(
      base,
      Arr.map(({ name }) => name),
    ),
  );
  return [
    ...pipe(
      base,
      Arr.map(({ name, value }) => ({
        name,
        value: Option.getOrElse(Rec.get(overridden, name), () => value),
      })),
    ),
    ...pipe(
      given,
      Arr.filter(({ name }) => !known.has(name)),
    ),
  ];
};

export const songFacts = ({ note, artist, genre, facts }: SongSource): readonly Fact[] =>
  merged(
    [
      ...factOf(NAME_ARTIST, artist),
      ...factOf(NAME_GENRE, genre),
      ...Option.match(note, { onNone: () => [], onSome: noteFacts }),
    ],
    facts,
  );
