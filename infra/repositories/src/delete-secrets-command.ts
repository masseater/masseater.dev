import { deleteRepoSecret, listRepoSecrets } from "@distilled.cloud/github/actions";
import { CredentialsFromEnv } from "@distilled.cloud/github/Credentials";
import { Array as Arr, Console, Effect, Schema, Stream } from "effect";
import { Command } from "effect/cli";

import { OWNER } from "#/credential/index.ts";
import { requestedNames, requestedRepositories } from "#/manage-repositories/index.ts";

/** @hime5 repositories.delete-secrets-command.broker-repository */
const BROKER_REPOSITORY = "masseater.dev";

/** @hime5 repositories.delete-secrets-command.page-size */
const PAGE_SIZE = 100;

const taggedError = Schema.TaggedError;

class SecretsKept extends taggedError<SecretsKept, { readonly brand: unique symbol }>()(
  "SecretsKept",
  {
    message: Schema.String,
  },
) {}

const deleteFrom = Effect.fn(function* deleteFrom(
  target: Readonly<{ repo: string; secrets: readonly string[] }>,
) {
  const present = yield* listRepoSecrets
    .items({ owner: OWNER, repo: target.repo, per_page: PAGE_SIZE })
    .pipe(Stream.runCollect, Effect.map(Arr.map(({ name }) => name)));
  const deletable = Arr.intersection(target.secrets, present);
  const absent = Arr.difference(target.secrets, present);
  yield* Effect.forEach(absent, (secret) => Console.log(`${secret} is not in ${target.repo}`), {
    concurrency: 1,
    discard: true,
  });
  yield* Effect.forEach(
    deletable,
    (secret) =>
      deleteRepoSecret({ owner: OWNER, repo: target.repo, secret_name: secret }).pipe(
        Effect.andThen(Console.log(`deleted ${secret} from ${target.repo}`)),
      ),
    { concurrency: 1, discard: true },
  );
});

/** @hime5 repositories.delete-secrets-command.delete-secrets */
const deleteSecrets = Effect.gen(function* deleteSecrets() {
  const secrets = yield* requestedNames("SECRETS");
  const repositories = yield* requestedRepositories("REPOSITORIES");
  if (Arr.contains(repositories, BROKER_REPOSITORY)) {
    return yield* SecretsKept.make({
      message: `${BROKER_REPOSITORY} holds the broker's own secrets`,
    });
  }
  yield* Effect.forEach(repositories, (repo) => deleteFrom({ repo, secrets }), {
    concurrency: 1,
    discard: true,
  });
  return Arr.length(repositories);
});

/**
 * @hime5 repositories.delete-secrets-command.command
 * @internal
 */
export const command = Command.make("delete-secrets", {}, () => deleteSecrets).pipe(
  Command.provide(CredentialsFromEnv),
);
