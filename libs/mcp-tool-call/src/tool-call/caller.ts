import type { AuthInfo } from "@modelcontextprotocol/server";
import { Option, pipe } from "effect";

/** @hime5 mcp-tool-call.caller.caller-claims */
export type CallerClaims = Readonly<Record<string, unknown>>;

/** @hime5 mcp-tool-call.caller.call-context */
export type CallContext = Readonly<{
  http?: Readonly<{ authInfo?: Readonly<{ clientId: string }> | undefined }> | undefined;
}>;

/** @hime5 mcp-tool-call.caller.unknown-client */
const UNKNOWN_CLIENT = "unknown";

/** @hime5 mcp-tool-call.caller.no-token */
const NO_TOKEN = "";

export const authInfoOf = (claims: CallerClaims): AuthInfo => ({
  token: NO_TOKEN,
  clientId: Option.fromNullishOr(claims["azp"] ?? claims["client_id"]).pipe(
    Option.map(String),
    Option.getOrElse(() => UNKNOWN_CLIENT),
  ),
  scopes: [],
});

export const clientOf = (ctx: CallContext): string =>
  pipe(
    Option.fromNullishOr(ctx.http),
    Option.flatMap(({ authInfo }) => Option.fromNullishOr(authInfo)),
    Option.map(({ clientId }) => clientId),
    Option.getOrElse(() => UNKNOWN_CLIENT),
  );
