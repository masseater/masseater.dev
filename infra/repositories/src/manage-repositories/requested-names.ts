import { mask } from "@r_masseater/node-repo/actions";
import { Array as Arr, Config, Effect, Schema, String as Str, pipe } from "effect";

import { installedRepositories } from "./installed-repositories.ts";

/** @hime5 repositories.requested-names.name */
const NAME = /^[A-Za-z0-9._-]+$/u;

const taggedError = Schema.TaggedError;

class NamesRejected extends taggedError<NamesRejected, { readonly brand: unique symbol }>()(
  "NamesRejected",
  {
    message: Schema.String,
  },
) {}

const namesIn = Effect.fn(function* namesIn(variable: string) {
  const value = yield* Config.String(variable).pipe(Config.withDefault(""));
  const names = pipe(Str.split(",")(value), Arr.map(Str.trim), Arr.filter(Str.isNonEmpty));
  if (!Arr.isReadonlyArrayNonEmpty(names)) {
    return yield* NamesRejected.make({ message: `${variable} is empty` });
  }
  if (
    !pipe(
      names,
      Arr.every((name) => NAME.test(name)),
    )
  ) {
    return yield* NamesRejected.make({ message: `${variable} holds an invalid name` });
  }
  return names;
});

const installedNamesIn = Effect.fn(function* installedNamesIn(variable: string) {
  const names = yield* namesIn(variable);
  yield* Effect.forEach(names, mask, { concurrency: 1, discard: true });
  const repositories = yield* installedRepositories;
  const installed = pipe(
    repositories,
    Arr.map(({ name }) => name),
  );
  const missing = Arr.difference(names, installed);
  if (Arr.isReadonlyArrayNonEmpty(missing)) {
    return yield* NamesRejected.make({
      message: `${Arr.join(missing, ", ")} is not installed for the GitHub App`,
    });
  }
  return names;
});

/** @internal */
export const requestedNames = namesIn;

/** @internal */
export const requestedRepositories = installedNamesIn;
