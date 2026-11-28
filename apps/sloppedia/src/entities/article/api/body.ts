import { Array as Arr, Effect, Option, Record as Rec, pipe } from "effect";
import type { MDXModule } from "mdx/types";

const once = <Value>(make: () => Value): (() => Value) => {
  let made: Option.Option<Value> = Option.none();
  return () =>
    Option.getOrElse(made, () => {
      const value = make();
      made = Option.some(value);
      return value;
    });
};

const loadBodies = (): Map<string, () => Promise<MDXModule>> => {
  const loaders = Rec.toEntries(import.meta.glob<MDXModule>("/content/*.md"));
  return new Map(
    pipe(
      loaders,
      Arr.map(([path, load]) => [path, once(load)] as const),
    ),
  );
};

const bodies = once(loadBodies);

const loaded = new Map<string, MDXModule>();

const pathOf = (slug: string): string => `/content/${slug}.md`;

export const findBody = (slug: string): Option.Option<() => Promise<MDXModule>> =>
  Option.fromUndefinedOr(bodies().get(pathOf(slug)));

export const findLoadedBody = (slug: string): Option.Option<MDXModule> =>
  Option.fromUndefinedOr(loaded.get(pathOf(slug)));

export const preloadBody = (slug: string): Effect.Effect<void> =>
  Option.match(findBody(slug), {
    onNone: () => Effect.void,
    onSome: (load) =>
      Effect.promise(load).pipe(
        Effect.map((body) => loaded.set(pathOf(slug), body)),
        Effect.asVoid,
      ),
  });
