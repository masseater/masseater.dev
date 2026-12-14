import { Option, pipe } from "effect";

/**
 * @hime5 plover.design-system.attributed
 * @stability experimental
 */
export interface Attributed<Out> {
  readonly attrs: (attributes: Readonly<Record<string, string | undefined>>) => Out;
}

/**
 * @hime5 plover.design-system.space
 * @stability experimental
 */
export type Space = "none" | "xs" | "sm" | "md" | "lg" | "xl";

/**
 * @hime5 plover.design-system.size
 * @stability experimental
 */
export type Size = "xs" | "sm" | "md" | "lg" | "xl";

/**
 * @hime5 plover.design-system.align
 * @stability experimental
 */
export type Align = "start" | "center" | "end" | "stretch" | "baseline";

/**
 * @hime5 plover.design-system.justify
 * @stability experimental
 */
export type Justify = "start" | "center" | "end" | "between";

/** @internal */
export const styled = <Out>(
  element: Attributed<Out>,
  slot: string,
  attributes: Readonly<Record<string, string | undefined>> = {},
): Out => element.attrs({ "data-slot": slot, ...attributes });

/** @internal */
export const shownWhen = (on: boolean | undefined, value: string): string | undefined =>
  pipe(
    Option.liftPredicate(value, () => on === true),
    Option.getOrUndefined,
  );

/** @internal */
export const flagged = (on: boolean | undefined): string | undefined => shownWhen(on, "");

/** @internal */
export const numberText = (value: number | undefined): string | undefined =>
  pipe(Option.fromUndefinedOr(value), Option.map(String), Option.getOrUndefined);
