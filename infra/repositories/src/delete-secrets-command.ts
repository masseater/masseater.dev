import { deleteRepoSecret, listRepoSecrets } from "@distilled.cloud/github/actions";
import { CredentialsFromEnv } from "@distilled.cloud/github/Credentials";
import { fail } from "@r_masseater/node-repo/github-workflow";
import { runMainWith } from "@r_masseater/node-repo/node-main";
import { Array as Arr, Console, Effect, Stream } from "effect";

import { OWNER } from "#/credential/index.ts";
import { requestedNames, requestedRepositories } from "#/manage-repositories/index.ts";

/** @hime5 repositories.delete-secrets-command.broker-repository */
const BROKER_REPOSITORY = "masseater.dev";

/** @hime5 repositories.delete-secrets-command.page-size */
const PAGE_SIZE = 100;

const deleteFrom = Effect.fn("deleteFrom")(function* deleteFrom(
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
    return yield* fail(`${BROKER_REPOSITORY} holds the broker's own secrets`);
  }
  yield* Effect.forEach(repositories, (repo) => deleteFrom({ repo, secrets }), {
    concurrency: 1,
    discard: true,
  });
  return Arr.length(repositories);
});

export const runDeleteSecrets = (): void => {
  runMainWith({ serviceName: "delete-secrets", services: CredentialsFromEnv })(deleteSecrets);
};
