import { Credentials } from "@distilled.cloud/github/Credentials";
import { fail, mask, setEnv } from "@r_masseater/node-repo/github-workflow";
import { runMain } from "@r_masseater/node-repo/node-main";
import { Array as Arr, Effect, Option, Redacted, pipe } from "effect";

import { brokerIdToken, issued } from "#/credential/index.ts";
import { installedRepositories } from "#/manage-repositories/index.ts";

/** @hime5 repositories.github-token-command.github-api */
const GITHUB_API = "https://api.github.com";

/** @hime5 repositories.github-token-command.user-agent */
const USER_AGENT = "masseater.dev";

/** @hime5 repositories.github-token-command.missing-from-broker */
const MISSING_FROM_BROKER =
  "The credential broker returned no GitHub token: check https://credentials.masseater.dev/github-app and the broker logs";

const maskPrivateNames = Effect.fn("maskPrivateNames")(function* maskPrivateNames(token: string) {
  const credentials = Effect.succeed({
    token: Redacted.make(token),
    apiBaseUrl: GITHUB_API,
    userAgent: USER_AGENT,
  });
  const repositories = yield* installedRepositories.pipe(
    Effect.provideService(Credentials, credentials),
  );
  const hidden = pipe(
    repositories,
    Arr.filter((repository) => repository.private && !repository.archived),
  );
  yield* Effect.forEach(hidden, ({ name }) => mask(name), { concurrency: 1, discard: true });
});

/** @hime5 repositories.github-token-command.broker-git-hub-token */
const brokerGitHubToken = Effect.gen(function* brokerGitHubToken() {
  const oidc = yield* brokerIdToken;
  yield* mask(oidc);
  const token = yield* issued({ only: "github", field: "githubToken", oidc }).pipe(
    Effect.flatMap(
      Option.match({ onNone: () => fail(MISSING_FROM_BROKER), onSome: Effect.succeed }),
    ),
  );
  yield* mask(token);
  yield* maskPrivateNames(token);
  yield* setEnv({ GITHUB_TOKEN: token });
});

export const runGithubToken = (): void => {
  runMain("broker-github-token")(brokerGitHubToken);
};
