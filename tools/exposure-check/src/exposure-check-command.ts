import { CredentialsFromEnv as CloudflareCredentials } from "@distilled.cloud/cloudflare/Credentials";
import { CredentialsFromEnv as GitHubCredentials } from "@distilled.cloud/github/Credentials";
import { runMain } from "@r_masseater/node-repo/node-main";
import { Config, Effect, Layer } from "effect";
import { FetchHttpClient } from "effect/http";

import { check } from "#/check.ts";

/** @hime5 exposure-check.exposure-check-command.services */
const services = Layer.mergeAll(CloudflareCredentials, GitHubCredentials).pipe(
  Layer.provideMerge(FetchHttpClient.layer),
);

/** @hime5 exposure-check.exposure-check-command.program */
const program = Config.String("CLOUDFLARE_ACCOUNT_ID").pipe(Effect.flatMap(check));

export const runExposureCheck = (): void => {
  services.pipe(
    Layer.build,
    Effect.flatMap((context) => Effect.provideContext(program, context)),
    Effect.scoped,
    runMain("exposure-check"),
  );
};
