import type { CreateTokenResponse } from "@distilled.cloud/cloudflare/accounts";
import { Effect, Option, Schema, pipe } from "effect";

import { plainSecret } from "#/shared/lib/plain-secret.ts";

const taggedError = Schema.TaggedError;

export class TokenValueMissing extends taggedError<
  TokenValueMissing,
  { readonly brand: unique symbol }
>()("TokenValueMissing", { tokenId: Schema.String }) {}

export const issuedToken = (
  created: Pick<CreateTokenResponse, "id" | "value">,
): Effect.Effect<string, TokenValueMissing> =>
  pipe(
    Option.fromNullishOr(created.value),
    Option.map(plainSecret),
    Effect.fromOption,
    Effect.mapError(() => TokenValueMissing.make({ tokenId: created.id ?? "" })),
  );
