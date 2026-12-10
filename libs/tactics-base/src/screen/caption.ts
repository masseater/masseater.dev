import { Array as Arr, Option, String as Str, pipe } from "effect";
import { CanvasTexture, NearestFilter } from "three";

/** @hime5 tactics-base.caption.caption */
export type Caption = Readonly<{
  lines: number;
  width: number;
  labelWidth: number;
  scale: number;
  boxWidth: number;
  boxHeight: number;
}>;

/** @hime5 tactics-base.caption.caption-request */
export type CaptionRequest = Readonly<{
  label: string;
  name: string;
  maxWidth: number;
  scale: number;
}>;

/** @hime5 tactics-base.caption.caption-writer */
export type CaptionWriter = Readonly<{
  texture: CanvasTexture;
  size: Readonly<{ width: number; height: number }>;
  write: (request: CaptionRequest) => Caption;
}>;

/** @hime5 tactics-base.caption.sheet */
const SHEET = { width: 512, height: 128, usable: 500 } as const;

/** @hime5 tactics-base.caption.type */
const TYPE = {
  font: "16px DotGothic16, 'BIZ UDPGothic', monospace",
  baseline: 14,
  line: 18,
} as const;

/** @hime5 tactics-base.caption.limits */
const LIMITS = { wrapped: 2, lines: 5, smallest: 1, gap: 20 } as const;

/** @hime5 tactics-base.caption.tokens */
const TOKENS = /[A-Za-z0-9_.]+-?|\s+|./gu;

/** @hime5 tactics-base.caption.none */
const NONE = 0;

/** @hime5 tactics-base.caption.step */
const STEP = 1;

/** @hime5 tactics-base.caption.empty */
const EMPTY = "";

/** @hime5 tactics-base.caption.measure */
type Measure = (text: string) => number;

/** @hime5 tactics-base.caption.wrapped */
type Wrapped = Readonly<{ done: readonly string[]; line: string }>;

const isBlank = (text: string): boolean => Str.isEmpty(Str.trim(text));

const closed = ({ done, line }: Wrapped): readonly string[] => {
  if (isBlank(line)) {
    return done;
  }
  return [...done, Str.trimEnd(line)];
};

const grown = (state: Wrapped, letter: string, fits: (text: string) => boolean): Wrapped => {
  if (Str.isNonEmpty(state.line) && !fits(state.line + letter)) {
    return { done: [...state.done, state.line], line: letter };
  }
  return { done: state.done, line: state.line + letter };
};

const splitLong = (state: Wrapped, token: string, fits: (text: string) => boolean): Wrapped => {
  let next = state;
  for (const letter of token) {
    next = grown(next, letter, fits);
  }
  return next;
};

const place = (state: Wrapped, token: string, fits: (text: string) => boolean): Wrapped => {
  if (fits(state.line + token)) {
    return { done: state.done, line: state.line + token };
  }
  const fresh: Wrapped = { done: closed(state), line: EMPTY };
  if (isBlank(token)) {
    return fresh;
  }
  if (fits(token)) {
    return { done: fresh.done, line: token };
  }
  return splitLong(fresh, token, fits);
};

const wrap = (name: string, fits: (text: string) => boolean): readonly string[] => {
  let state: Wrapped = { done: [], line: EMPTY };
  const tokens = pipe(
    name,
    Str.match(TOKENS),
    Option.getOrElse((): readonly string[] => []),
  );
  for (const token of tokens) {
    state = place(state, token, fits);
  }
  return closed(state);
};

const fitting =
  (measure: Measure, { maxWidth }: CaptionRequest) =>
  (scale: number) =>
  (text: string): boolean =>
    measure(text) <= Math.min(SHEET.usable, maxWidth / scale);

const settle = (
  request: CaptionRequest,
  measure: Measure,
): Readonly<{ scale: number; lines: readonly string[] }> => {
  const fits = fitting(measure, request);
  let { scale } = request;
  let lines = wrap(request.name, fits(scale));
  while (scale > LIMITS.smallest && lines.length > LIMITS.wrapped) {
    scale -= STEP;
    lines = wrap(request.name, fits(scale));
  }
  return { scale, lines: Arr.take(lines, LIMITS.lines) };
};

const widest = (lines: readonly string[], measure: Measure): number =>
  Math.max(
    NONE,
    ...pipe(
      lines,
      Arr.map((line) => Math.ceil(measure(line))),
    ),
  );

const draw = (context: CanvasRenderingContext2D, label: string, lines: readonly string[]): void => {
  context.clearRect(NONE, NONE, SHEET.width, SHEET.height);
  context.fillText(label, NONE, TYPE.baseline);
  for (const [index, line] of lines.entries()) {
    context.fillText(line, NONE, TYPE.line * (index + STEP) + TYPE.baseline);
  }
};

const prepare = (context: CanvasRenderingContext2D): void => {
  context.font = TYPE.font;
  context.textBaseline = "alphabetic";
  context.fillStyle = "#fff";
};

/** @hime5 tactics-base.caption.blank */
const blank: Caption = {
  lines: STEP,
  width: NONE,
  labelWidth: NONE,
  scale: STEP,
  boxWidth: NONE,
  boxHeight: NONE,
};

export const createCaptionWriter = (): CaptionWriter => {
  const canvas = document.createElement("canvas");
  canvas.width = SHEET.width;
  canvas.height = SHEET.height;
  const texture = new CanvasTexture(canvas);
  texture.magFilter = NearestFilter;
  texture.minFilter = NearestFilter;
  texture.generateMipmaps = false;
  const write = (request: CaptionRequest): Caption =>
    pipe(
      Option.fromNullishOr(canvas.getContext("2d")),
      Option.map((context) => {
        prepare(context);
        const measure: Measure = (text) => context.measureText(text).width;
        const { scale, lines } = settle(request, measure);
        draw(context, request.label, lines);
        texture.needsUpdate = true;
        const width = widest(lines, measure);
        const labelWidth = Math.ceil(measure(request.label));
        return {
          lines: lines.length,
          width,
          labelWidth,
          scale,
          boxWidth: Math.max(labelWidth, width * scale),
          boxHeight: LIMITS.gap + lines.length * TYPE.line * scale,
        };
      }),
      Option.getOrElse(() => blank),
    );
  return { texture, size: { width: SHEET.width, height: SHEET.height }, write };
};
