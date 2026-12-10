import { Array as Arr, Effect, Option, Record as Rec, pipe } from "effect";

import { HUB_SECRET_NAMES } from "./credential-grants.ts";
import type { HubSecretName } from "./credential-grants.ts";
import { grantKeys } from "./github-oidc.ts";
import type { Claims } from "./github-oidc.ts";

/** @hime5 repositories.hub-secrets.hub-secrets-input */
export type HubSecretsInput = Readonly<{
  secrets: Readonly<Record<HubSecretName, SecretsStoreSecret>>;
  grants: Readonly<Record<string, readonly string[]>>;
  claims: typeof Claims.Type;
}>;

const isReadable = (input: HubSecretsInput, name: HubSecretName): boolean =>
  Arr.some(grantKeys(input.claims), (key) => Arr.contains(input.grants[name] ?? [], key));

const read = (
  input: HubSecretsInput,
  name: HubSecretName,
): Effect.Effect<readonly [HubSecretName, string]> =>
  Effect.promise(() => input.secrets[name].get()).pipe(
    Effect.map((value) => [name, value] as const),
  );

export const issueHubSecrets = (
  input: HubSecretsInput,
): Effect.Effect<Option.Option<Readonly<{ secrets: Readonly<Record<string, string>> }>>> => {
  const readable = pipe(
    HUB_SECRET_NAMES,
    Arr.filter((name) => isReadable(input, name)),
  );
  return Effect.forEach(readable, (name) => read(input, name), { concurrency: 1 }).pipe(
    Effect.map((entries) =>
      pipe(
        Option.liftPredicate(entries, Arr.isReadonlyArrayNonEmpty),
        Option.map((found) => ({ secrets: Rec.fromEntries(found) })),
      ),
    ),
  );
};
