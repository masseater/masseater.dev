import { Context, Effect } from "effect";
import { createRemoteJWKSet, jwtVerify } from "jose";

import { malformed } from "./malformed.ts";
import type { Malformed } from "./malformed.ts";

/** @hime5 task-cache.token.issuer */
const ISSUER = "https://token.actions.githubusercontent.com";

/** @hime5 task-cache.token.presented */
export interface Presented {
  readonly token: string;
  readonly audience: string;
}

/** @hime5 task-cache.token.verify-token */
export type VerifyToken = (
  presented: Presented,
) => Effect.Effect<Readonly<{ payload: unknown }>, Malformed>;

/** @hime5 task-cache.token.verifier */
export const TokenVerifier = Context.Reference<VerifyToken>("task-cache/TokenVerifier", {
  defaultValue: () => {
    const jwks = createRemoteJWKSet(new URL(`${ISSUER}/.well-known/jwks`));
    const verify: VerifyToken = (presented) =>
      Effect.tryPromise({
        try: () =>
          jwtVerify(presented.token, jwks, { issuer: ISSUER, audience: presented.audience }),
        catch: malformed,
      });
    return verify;
  },
});
