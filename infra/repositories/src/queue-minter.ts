import type { GitHubAppEnv } from "#/credential/index.ts";
import type { Minter } from "#/land-queued-pulls/index.ts";
import { mintGitHubToken, ownsSource } from "#/mint-github-token/index.ts";

export const queueMinter = (env: GitHubAppEnv): Minter => ({
  mint: (grant) => mintGitHubToken({ env, grant }),
  ownsSource: (repository) => ownsSource({ env, repository }),
});
