import type { AuthInfo } from "@modelcontextprotocol/server";
import { Array as Arr, Option, Schema, pipe } from "effect";

/** @hime5 mcp-tool-call.caller.caller-claims */
export type CallerClaims = Readonly<Record<string, unknown>>;

/** @hime5 mcp-tool-call.caller.call-context */
export type CallContext = Readonly<{
  http?:
    | Readonly<{
        authInfo?:
          | Readonly<{ clientId: string; extra?: Readonly<Record<string, unknown>> | undefined }>
          | undefined;
      }>
    | undefined;
}>;

type CallerAuth = NonNullable<NonNullable<CallContext["http"]>["authInfo"]>;

/** @hime5 mcp-tool-call.caller.verified-caller */
export type VerifiedCaller = Readonly<{ claims: CallerClaims; headers: Headers }>;

/** @hime5 mcp-tool-call.caller.unknown-client */
const UNKNOWN_CLIENT = "unknown";

/** @hime5 mcp-tool-call.caller.no-token */
const NO_TOKEN = "";

/** @hime5 mcp-tool-call.caller.principal-key */
const PRINCIPAL_KEY = "principal";

/** @hime5 mcp-tool-call.caller.identity-claims */
const IDENTITY_CLAIMS = ["common_name", "email", "sub"] as const;

/** @hime5 mcp-tool-call.caller.client-headers */
const CLIENT_HEADERS = ["x-forwarded-user-agent", "user-agent"] as const;

const nonEmpty = Schema.decodeUnknownOption(Schema.NonEmptyString);

const firstOf = <Key extends string>(
  keys: readonly Key[],
  read: (key: Key) => unknown,
): Option.Option<string> => Arr.findFirst(keys, (key) => nonEmpty(read(key)));

const principalOfClaims = (claims: CallerClaims): string =>
  pipe(
    firstOf(IDENTITY_CLAIMS, (key) => claims[key]),
    Option.getOrElse(() => UNKNOWN_CLIENT),
  );

const clientOfHeaders = (headers: Headers): string =>
  pipe(
    firstOf(CLIENT_HEADERS, (name) => headers.get(name)),
    Option.getOrElse(() => UNKNOWN_CLIENT),
  );

export const authInfoOf = ({ claims, headers }: VerifiedCaller): AuthInfo => ({
  token: NO_TOKEN,
  clientId: clientOfHeaders(headers),
  scopes: [],
  extra: { [PRINCIPAL_KEY]: principalOfClaims(claims) },
});

const authInfoIn = (ctx: CallContext): Option.Option<CallerAuth> =>
  pipe(
    Option.fromNullishOr(ctx.http),
    Option.flatMap(({ authInfo }) => Option.fromNullishOr(authInfo)),
  );

export const clientOf = (ctx: CallContext): string =>
  pipe(
    authInfoIn(ctx),
    Option.map(({ clientId }) => clientId),
    Option.getOrElse(() => UNKNOWN_CLIENT),
  );

export const principalOf = (ctx: CallContext): string =>
  pipe(
    authInfoIn(ctx),
    Option.flatMap(({ extra }) => Option.fromNullishOr(extra)),
    Option.flatMap((found) => Option.fromNullishOr(found[PRINCIPAL_KEY])),
    Option.flatMap(nonEmpty),
    Option.getOrElse(() => UNKNOWN_CLIENT),
  );
