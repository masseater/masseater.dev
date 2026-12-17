import { Effect, Option } from "effect";

import { isSharedGranted } from "./github-oidc.ts";
import type { Claims } from "./github-oidc.ts";

/** @hime5 repositories.shared-keys.shared-keys-input */
export type SharedKeysInput = Readonly<{
  token: SecretsStoreSecret;
  grants: Readonly<Record<string, readonly string[]>>;
  claims: typeof Claims.Type;
}>;

export const issueSharedKeys = (
  input: SharedKeysInput,
): Effect.Effect<Option.Option<Readonly<{ claudeCodeOauthToken: string }>>> => {
  if (!isSharedGranted(input.grants)(input.claims)) {
    return Effect.succeedNone;
  }
  return Effect.promise(() => input.token.get()).pipe(
    Effect.map((claudeCodeOauthToken) => Option.some({ claudeCodeOauthToken })),
  );
};
