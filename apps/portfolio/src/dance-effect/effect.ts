import { Array as Arr, Option, String as Str, pipe } from "effect";

/** @hime5 portfolio.dance-effect.effect.pass */
export type Pass = Readonly<{
  frag: string;
  target: Option.Option<string>;
  persistent: boolean;
  inputs: readonly string[];
}>;

/** @hime5 portfolio.dance-effect.effect.text-row */
export type TextRow = Readonly<{ text: string; cells: boolean }>;

/** @hime5 portfolio.dance-effect.effect.gpu-pass */
export type GpuPass = Readonly<{ code: string; inputs: readonly string[] }>;

/** @hime5 portfolio.dance-effect.effect.gpu-compute */
export type GpuCompute = Readonly<{ code: string; workgroups: number }>;

/** @hime5 portfolio.dance-effect.effect.gpu-effect */
export type GpuEffect = Readonly<{ passes: readonly GpuPass[]; computes: readonly GpuCompute[] }>;

/** @hime5 portfolio.effect.screen */
export const SCREEN = { width: 1920, height: 1080 } as const;

/** @hime5 portfolio.dance-effect.effect.dance-effect */
export type DanceEffect = Readonly<{
  note: string;
  texts: readonly TextRow[];
  history: boolean;
  passes: readonly Pass[];
}>;

/** @hime5 portfolio.effect.note */
const NOTE = "// note:";

/** @hime5 portfolio.effect.pass */
const PASS = "// pass:";

/** @hime5 portfolio.effect.text */
const TEXT = "// text:";

/** @hime5 portfolio.effect.glyphs */
const GLYPHS = "// glyphs:";

/** @hime5 portfolio.effect.uses */
const USES = "// uses:";

/** @hime5 portfolio.effect.history */
const HISTORY = "history";

/** @hime5 portfolio.effect.persistent */
const PERSISTENT = "persistent";

/** @hime5 portfolio.dance-effect.effect.draft */
type Draft = Readonly<{ header: string; lines: readonly string[] }>;

type Unlinked = Omit<Pass, "inputs">;

const passOf = ({ header, lines }: Draft): Unlinked => {
  const words = pipe(header, Str.trim, Str.split(" "), Arr.filter(Str.isNonEmpty));
  return {
    frag: Arr.join(lines, "\n"),
    target: pipe(
      Arr.head(words),
      Option.filter((word) => word !== PERSISTENT),
    ),
    persistent: Arr.contains(words, PERSISTENT),
  };
};

/** @hime5 portfolio.effect.next */
const NEXT = 1;

/** @hime5 portfolio.effect.first */
const FIRST = 0;

const isPass = Str.startsWith(PASS);

/** @hime5 portfolio.dance-effect.effect.header */
type Header = Readonly<{ header: string; start: number }>;

const draftsOf = (lines: readonly string[]): readonly Draft[] => {
  const headers = pipe(
    lines,
    Arr.flatMap((line, index) =>
      pipe(
        Option.liftPredicate(line, isPass),
        Option.map((found): Header => ({
          header: Str.slice(PASS.length)(found),
          start: index + NEXT,
        })),
        Option.toArray,
      ),
    ),
  );
  return pipe(
    headers,
    Arr.match({
      onEmpty: (): readonly Header[] => [{ header: "", start: FIRST }],
      onNonEmpty: (found): readonly Header[] => found,
    }),
    Arr.map(({ header, start }) => ({
      header,
      lines: pipe(
        lines,
        Arr.drop(start),
        Arr.takeWhile((line) => !isPass(line)),
      ),
    })),
  );
};

const headerValue =
  (prefix: string) =>
  (line: string): string =>
    pipe(line, Str.slice(prefix.length), Str.trim);

const isText = (line: string): boolean =>
  Str.startsWith(TEXT)(line) || Str.startsWith(GLYPHS)(line);

const isHeader = (line: string): boolean =>
  Str.startsWith(NOTE)(line) || Str.startsWith(USES)(line) || isText(line);

const inputsOf =
  (passes: readonly Unlinked[]) =>
  (pass: Unlinked): readonly string[] =>
    pipe(
      passes,
      Arr.flatMap((other) => Option.toArray(other.target)),
      Arr.filter((name) => pass.persistent || !Option.contains(pass.target, name)),
      Arr.dedupe,
    );

const linked = (passes: readonly Unlinked[]): readonly Pass[] =>
  pipe(
    passes,
    Arr.map((pass) => ({ ...pass, inputs: inputsOf(passes)(pass) })),
  );

const textRowOf = (line: string): TextRow => {
  if (Str.startsWith(GLYPHS)(line)) {
    return { text: headerValue(GLYPHS)(line), cells: true };
  }
  return { text: headerValue(TEXT)(line), cells: false };
};

export const parseEffect = (source: string): DanceEffect => {
  const lines = Str.split(source, "\n");
  const note = pipe(
    lines,
    Arr.findFirst(Str.startsWith(NOTE)),
    Option.map(headerValue(NOTE)),
    Option.getOrElse(() => ""),
  );
  const texts = pipe(lines, Arr.filter(isText), Arr.map(textRowOf));
  const history = pipe(
    lines,
    Arr.filter(Str.startsWith(USES)),
    Arr.map(headerValue(USES)),
    Arr.contains(HISTORY),
  );
  const body = pipe(
    lines,
    Arr.filter((line) => !isHeader(line)),
  );
  return { note, texts, history, passes: linked(pipe(draftsOf(body), Arr.map(passOf))) };
};
