import { Array as Arr, Option, pipe } from "effect";

import type { TextRow } from "#/dance-effect/index.ts";

import type { Fn } from "./fn.ts";
import { TEXT_ROWS } from "./renderer.ts";

/** @hime5 portfolio.glyphs.width */
const WIDTH = 2048;

/** @hime5 portfolio.glyphs.row-height */
const ROW_HEIGHT = 128;

/** @hime5 portfolio.glyphs.font */
const FONT = '700 96px "Noto Sans JP", "Hiragino Sans", sans-serif';

/** @hime5 portfolio.glyphs.half */
const HALF = 0.5;

/** @hime5 portfolio.glyphs.left */
const LEFT = 0;

/** @hime5 portfolio.glyphs.cell */
const CELL = ROW_HEIGHT;

/** @hime5 portfolio.dance-stage.glyphs.glyphs */
export type Glyphs = Readonly<{ canvas: HTMLCanvasElement; widths: readonly number[] }>;

/** @hime5 portfolio.dance-stage.glyphs.row-input */
type RowInput = Readonly<{ context: CanvasRenderingContext2D; row: TextRow; middle: number }>;

const drawRow: Fn<RowInput, number> = ({ context, row, middle }) => {
  if (!row.cells) {
    context.textAlign = "left";
    context.fillText(row.text, LEFT, middle, WIDTH);
    return Math.min(context.measureText(row.text).width, WIDTH) / WIDTH;
  }
  const characters = Arr.fromIterable(row.text);
  context.textAlign = "center";
  for (const [index, character] of characters.entries()) {
    context.fillText(character, (index + HALF) * CELL, middle, CELL);
  }
  return Math.min(characters.length * CELL, WIDTH) / WIDTH;
};

export const drawGlyphs: Fn<readonly TextRow[], Option.Option<Glyphs>> = (texts) => {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = ROW_HEIGHT * TEXT_ROWS;
  return pipe(
    Option.fromNullishOr(canvas.getContext("2d")),
    Option.map((context) => {
      context.font = FONT;
      context.fillStyle = "white";
      context.textBaseline = "middle";
      const widths = pipe(
        Arr.take(texts, TEXT_ROWS),
        Arr.map((row, index) => drawRow({ context, row, middle: (index + HALF) * ROW_HEIGHT })),
      );
      return { canvas, widths };
    }),
  );
};
