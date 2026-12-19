import type { GitHubAppEnv, HubSecretName } from "#/credential/index.ts";

import type { SideRouteInput } from "./side-routes.ts";

/** @hime5 repositories.credential-broker-env.credential-broker-env */
export type CredentialBrokerEnv = GitHubAppEnv &
  SideRouteInput["env"] &
  Readonly<Record<HubSecretName, SecretsStoreSecret>> &
  Readonly<{
    ROOT_TOKEN: SecretsStoreSecret;
    CLAUDE_CODE_OAUTH_TOKEN: SecretsStoreSecret;
    NPM_TOKEN?: SecretsStoreSecret;
    ACCOUNT_ID: string;
    GRANTS: string;
    GRANT_PROFILES: string;
    WORKFLOW_GRANTS: string;
  }>;
