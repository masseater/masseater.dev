import { Option, Predicate, Record as Rec, pipe } from "effect";

/** @stability experimental */
export interface Attributed<Out> {
  readonly attrs: (attributes: Readonly<Record<string, string | undefined>>) => Out;
}

/**
 * @hime5 plover.design-system.space
 * @stability experimental
 */
export type Space = "none" | "xs" | "sm" | "md" | "lg" | "xl";

/** @stability experimental */
export type Size = Exclude<Space, "none">;

/**
 * @hime5 plover.design-system.placement
 * @stability experimental
 */
export type Placement = "start" | "end" | "center" | "stretch" | "baseline" | "between";

/** @stability experimental */
export type Edge = Extract<Placement, "start" | "end">;

/** @stability experimental */
export type Align = Exclude<Placement, "between">;

/** @stability experimental */
export type Justify = Exclude<Placement, "stretch" | "baseline">;

/** @internal */
export const SIZES: readonly Size[] = ["xs", "sm", "md", "lg", "xl"];

/** @internal */
export const trait = <Out>(
  element: Attributed<Out>,
  attributes: Readonly<Record<string, string | undefined>>,
): Out => element.attrs(Rec.filter(attributes, Predicate.isNotUndefined));

/** @internal */
export const styled = <Out>(
  element: Attributed<Out>,
  slot: string,
  attributes: Readonly<Record<string, string | undefined>> = {},
): Out => trait(element, { "data-slot": slot, ...attributes });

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
