import { CredentialsFromEnv } from "@distilled.cloud/github/Credentials";
import { publicCheckouts } from "@masseater.dev/public-checkouts";
import { mask } from "@r_masseater/node-repo/actions";
import { run } from "@r_masseater/node-repo/process";
import { Array as Arr, Console, Effect, Schema, String as Str, pipe } from "effect";
import { Command } from "effect/cli";

import { installedRepositories } from "#/manage-repositories/index.ts";

type Checkout = Effect.Success<typeof publicCheckouts>[number];

/** @hime5 repositories.private-names-command.special */
const SPECIAL = /[.[\]*^$()+?{}|\\]/gu;

/** @hime5 repositories.private-names-command.separator */
const SEPARATOR = /[-_]/gu;

/** @hime5 repositories.private-names-command.no-match */
const NO_MATCH = 1;

/** @hime5 repositories.private-names-command.file-and-line */
const FILE_AND_LINE = 2;

const taggedError = Schema.TaggedError;

class PrivateNamesUnsafe extends taggedError<
  PrivateNamesUnsafe,
  { readonly brand: unique symbol }
>()("PrivateNamesUnsafe", {
  message: Schema.String,
}) {}

const outsideIdentifiers = (pattern: string): string =>
  `(^|[^A-Za-z0-9_])${pattern}([^A-Za-z0-9_]|$)`;

const patternsOf = (name: string): readonly string[] => {
  const escaped = Str.replaceAll(SPECIAL, String.raw`\$&`)(name);
  const loose = Str.replaceAll(SEPARATOR, "[-_]?")(escaped);
  return pipe(
    [loose],
    Arr.filter((pattern) => pattern !== escaped),
    Arr.map(outsideIdentifiers),
    Arr.prepend(`masseater/${escaped}([^A-Za-z0-9_.-]|$)`),
  );
};

const hitsIn = Effect.fn(function* hitsIn({
  checkout: { repository, directory },
  regex,
}: Readonly<{ checkout: Checkout; regex: string }>) {
  const output = yield* run("git", ["-C", directory, "grep", "-n", "-I", "-i", "-E", regex]).pipe(
    Effect.catchTag("CommandFailed", ({ code }) => {
      if (code === NO_MATCH) {
        return Effect.succeed("");
      }
      return PrivateNamesUnsafe.make({ message: `git grep failed in ${repository}` });
    }),
  );
  return pipe(
    Str.split("\n")(output),
    Arr.filter(Str.isNonEmpty),
    Arr.map((line) => pipe(Str.split(":")(line), Arr.take(FILE_AND_LINE), Arr.join(":"))),
    Arr.map((hit) => `${repository}/${hit}`),
  );
});

/** @hime5 repositories.private-names-command.private-regex */
const privateRegex = Effect.gen(function* privateRegex() {
  const repositories = yield* installedRepositories;
  const names = pipe(
    repositories,
    Arr.filter((repository) => repository.private),
    Arr.map(({ name }) => name),
  );
  if (!Arr.isReadonlyArrayNonEmpty(names)) {
    return yield* PrivateNamesUnsafe.make({
      message: "The GitHub App listed no private repository",
    });
  }
  yield* Effect.forEach(names, mask, { concurrency: 1, discard: true });
  return pipe(names, Arr.flatMap(patternsOf), Arr.join("|"));
});

/** @hime5 repositories.private-names-command.private-names */
const privateNames = Effect.gen(function* privateNames() {
  const regex = yield* privateRegex;
  const checkouts = yield* publicCheckouts;
  const hits = yield* Effect.forEach(checkouts, (checkout) => hitsIn({ checkout, regex }), {
    concurrency: 1,
  }).pipe(Effect.map(Arr.flatten));
  yield* Effect.forEach(hits, (hit) => Console.log(`::error::${hit} names a private repository`), {
    concurrency: 1,
    discard: true,
  });
  if (Arr.isReadonlyArrayNonEmpty(hits)) {
    return yield* PrivateNamesUnsafe.make({
      message: `${Arr.length(hits)} lines name a private repository`,
    });
  }
  return Arr.length(hits);
});

/**
 * @hime5 repositories.private-names-command.command
 * @internal
 */
export const command = Command.make("private-names", {}, () =>
  privateNames.pipe(Effect.scoped),
).pipe(Command.provide(CredentialsFromEnv));
