import type { GitHubAppEnv } from "#/entities/credential/index.ts";
import type { Minter } from "#/features/land-queued-pulls/index.ts";
import { mintGitHubToken, ownsSource } from "#/features/mint-github-token/index.ts";

export const queueMinter = (env: GitHubAppEnv): Minter => ({
  mint: (grant) => mintGitHubToken({ env, grant }),
  ownsSource: (repository) => ownsSource({ env, repository }),
});
