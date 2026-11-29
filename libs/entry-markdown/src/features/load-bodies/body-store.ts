import { Array as Arr, Effect, Option, Record as Rec, pipe } from "effect";
import type { MDXModule } from "mdx/types";

export type BodyLoaders<Module = MDXModule> = Readonly<Record<string, () => Promise<Module>>>;

export type BodyStore<Module = MDXModule> = Readonly<{
  find: (path: string) => Option.Option<() => Promise<Module>>;
  findLoaded: (path: string) => Option.Option<Module>;
  preload: (path: string) => Effect.Effect<void>;
}>;

const once = <Value>(make: () => Value): (() => Value) => {
  let made: Option.Option<Value> = Option.none();
  return () =>
    Option.getOrElse(made, () => {
      const value = make();
      made = Option.some(value);
      return value;
    });
};

export const bodyStore = <Module = MDXModule>(
  loaders: () => BodyLoaders<Module>,
): BodyStore<Module> => {
  const entries = (): readonly (readonly [string, () => Promise<Module>])[] =>
    pipe(
      Rec.toEntries(loaders()),
      Arr.map(([path, load]) => [path, once(load)] as const),
    );
  const bodies = once(() => new Map(entries()));
  const loaded = new Map<string, Module>();
  const find = (path: string): Option.Option<() => Promise<Module>> =>
    Option.fromUndefinedOr(bodies().get(path));
  return {
    find,
    findLoaded: (path) => Option.fromUndefinedOr(loaded.get(path)),
    preload: (path) =>
      Option.match(find(path), {
        onNone: () => Effect.void,
        onSome: (load) =>
          Effect.promise(load).pipe(
            Effect.map((body) => loaded.set(path, body)),
            Effect.asVoid,
          ),
      }),
  };
};
