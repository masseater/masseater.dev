import { Number as Num } from "effect";

/** @hime5 daw-view.math.span */
export interface Span {
  readonly low: number;
  readonly high: number;
}

export const clamp =
  ({ low, high }: Span) =>
  (value: number): number =>
    Num.clamp(value, { minimum: low, maximum: high });
