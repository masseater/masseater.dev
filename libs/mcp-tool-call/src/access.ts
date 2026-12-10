import { Effect, Option, Schema } from "effect";
import { createRemoteJWKSet, jwtVerify } from "jose";
import type { JWTVerifyGetKey } from "jose";

/** @hime5 mcp-tool-call.access.access-verifier */
export type AccessVerifier = Readonly<{
  keys: JWTVerifyGetKey;
  teamDomain: string;
  audience: string;
}>;

/** @hime5 mcp-tool-call.access.access-header */
const ACCESS_HEADER = "cf-access-jwt-assertion";

/** @hime5 mcp-tool-call.access.algorithms */
const ALGORITHMS = ["RS256"];

const taggedError = Schema.TaggedError;

class AccessDenied extends taggedError<AccessDenied, { readonly brand: unique symbol }>()(
  "AccessDenied",
  { reason: Schema.String },
) {}

const issuerOf = (teamDomain: string): string => `https://${teamDomain}`;

export const certsUrl = (teamDomain: string): URL =>
  new URL(`${issuerOf(teamDomain)}/cdn-cgi/access/certs`);

export const accessVerifierOf = (teamDomain: string, audience: string): AccessVerifier => ({
  keys: createRemoteJWKSet(certsUrl(teamDomain)),
  teamDomain,
  audience,
});

export const verifyAccess = Effect.fn("verifyAccess")(function* verifyAccess(
  request: Request,
  { keys, teamDomain, audience }: AccessVerifier,
) {
  const token = yield* Effect.fromOption(
    Option.fromNullishOr(request.headers.get(ACCESS_HEADER)),
  ).pipe(Effect.mapError(() => AccessDenied.make({ reason: "access token missing" })));
  const { payload } = yield* Effect.tryPromise({
    try: () =>
      jwtVerify(token, keys, { issuer: issuerOf(teamDomain), audience, algorithms: ALGORITHMS }),
    catch: (cause) => AccessDenied.make({ reason: String(cause) }),
  });
  return payload;
});
