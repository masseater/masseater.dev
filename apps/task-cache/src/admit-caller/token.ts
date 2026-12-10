import { Context } from "effect";
import { createRemoteJWKSet, jwtVerify } from "jose";

/** @hime5 task-cache.token.issuer */
const ISSUER = "https://token.actions.githubusercontent.com";

/** @hime5 task-cache.token.presented */
export interface Presented {
  readonly token: string;
  readonly audience: string;
}

/** @hime5 task-cache.token.verify-token */
export type VerifyToken = (presented: Presented) => Promise<Readonly<{ payload: unknown }>>;

/** @hime5 task-cache.token.verifier */
export const TokenVerifier = Context.Reference<VerifyToken>("task-cache/TokenVerifier", {
  defaultValue: () => {
    const jwks = createRemoteJWKSet(new URL(`${ISSUER}/.well-known/jwks`));
    const verify: VerifyToken = (presented) =>
      jwtVerify(presented.token, jwks, { issuer: ISSUER, audience: presented.audience });
    return verify;
  },
});
