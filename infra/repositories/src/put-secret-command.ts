import { createOrUpdateRepoSecret } from "@distilled.cloud/github/actions";
import { CredentialsFromEnv } from "@distilled.cloud/github/Credentials";
import { Array as Arr, Config, Console, Effect, Schema, String as Str, pipe } from "effect";
import { Command } from "effect/cli";

import { OWNER } from "#/credential/index.ts";
import { requestedNames } from "#/manage-repositories/index.ts";

/** @hime5 repositories.put-secret-command.invalid */
const INVALID = "SEALED holds an entry that is not repo:key_id:base64 from the secret-keys task";

/** @hime5 repositories.put-secret-command.sealed */
const Sealed = Schema.Tuple([
  Schema.String.check(Schema.isPattern(/^[A-Za-z0-9._-]+$/u)),
  Schema.String.check(Schema.isPattern(/^[0-9]+$/u)),
  Schema.String.check(Schema.isPattern(/^[A-Za-z0-9+/=]+$/u)),
]);

const taggedError = Schema.TaggedError;

class SealedInvalid extends taggedError<SealedInvalid, { readonly brand: unique symbol }>()(
  "SealedInvalid",
  {
    message: Schema.String,
  },
) {}

const decodeSealed = Schema.decodeUnknownEffect(Sealed);

const parsed = Effect.fn(function* parsed(entry: string) {
  return yield* decodeSealed(Str.split(":")(entry)).pipe(
    Effect.mapError(() => SealedInvalid.make({ message: INVALID })),
  );
});

const putOne = Effect.fn(function* putOne(
  secret: string,
  [repo, keyId, value]: typeof Sealed.Type,
) {
  yield* createOrUpdateRepoSecret({
    owner: OWNER,
    repo,
    secret_name: secret,
    encrypted_value: value,
    key_id: keyId,
  });
  yield* Console.log(`set ${secret} in ${repo}`);
});

/** @hime5 repositories.put-secret-command.put-secret */
const putSecret = Effect.gen(function* putSecret() {
  const [secret] = yield* requestedNames("SECRET");
  const raw = yield* Config.String("SEALED");
  const entries = yield* Effect.forEach(
    pipe(Str.split(",")(raw), Arr.map(Str.trim), Arr.filter(Str.isNonEmpty)),
    parsed,
    { concurrency: 1 },
  );
  yield* Effect.forEach(entries, (entry) => putOne(secret, entry), {
    concurrency: 1,
    discard: true,
  });
});

/**
 * @hime5 repositories.put-secret-command.command
 * @internal
 */
export const command = Command.make("put-secret", {}, () => putSecret).pipe(
  Command.provide(CredentialsFromEnv),
);
