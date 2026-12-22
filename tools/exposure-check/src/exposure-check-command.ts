import { CredentialsFromEnv as CloudflareCredentials } from "@distilled.cloud/cloudflare/Credentials";
import { CredentialsFromEnv as GitHubCredentials } from "@distilled.cloud/github/Credentials";
import { Config, Effect, Layer } from "effect";
import { Command } from "effect/cli";

import { check } from "#/check.ts";

/** @hime5 exposure-check.exposure-check-command.credentials */
const credentials = Layer.mergeAll(CloudflareCredentials, GitHubCredentials);

/** @hime5 exposure-check.exposure-check-command.program */
const program = Config.String("CLOUDFLARE_ACCOUNT_ID").pipe(Effect.flatMap(check));

/**
 * @hime5 exposure-check.exposure-check-command.command
 * @internal
 */
export const command = Command.make("exposure-check", {}, () => program).pipe(
  Command.provide(credentials),
);
