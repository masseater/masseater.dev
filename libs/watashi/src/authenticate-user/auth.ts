import { Effect, Option } from "effect";

import type { Credential } from "#/api/index.ts";
import type { ServiceToken, Settings } from "#/config/index.ts";
import { WatashiFailed, REASON } from "#/errors.ts";
import type { Services } from "#/services.ts";

import { storedServiceToken } from "./agent-store.ts";
import { freshAccessToken } from "./credentials.ts";
import type { CredentialsError } from "./credentials.ts";

/** @hime5 watashi.auth.not-logged-in */
const notLoggedIn = WatashiFailed.make({
  reason: REASON.notLoggedIn,
  message:
    "ログインしていない。watashi login を実行するか、MCP_ACCESS_CLIENT_ID と MCP_ACCESS_CLIENT_SECRET を設定するか、agent-credentials バケットを読める CLOUDFLARE_API_TOKEN と CLOUDFLARE_ACCOUNT_ID を設定する。",
});

const serviceCredential = ({ id, secret }: ServiceToken): Credential => ({
  kind: "service",
  id,
  secret,
});

const storedCredential = (
  current: Settings,
): Effect.Effect<Option.Option<Credential>, never, Services> =>
  Option.match(current.agentStore, {
    onNone: () => Effect.succeedNone,
    onSome: (store) => storedServiceToken(store).pipe(Effect.map(Option.map(serviceCredential))),
  });

/** @internal */
export const credential = (
  current: Settings,
): Effect.Effect<Option.Option<Credential>, CredentialsError, Services> =>
  Option.match(current.service, {
    onSome: (token) => Effect.succeedSome(serviceCredential(token)),
    onNone: () =>
      freshAccessToken(current.home).pipe(
        Effect.map(Option.map((token): Credential => ({ kind: "bearer", token }))),
        Effect.flatMap(
          Option.match({
            onSome: (found) => Effect.succeedSome(found),
            onNone: () => storedCredential(current),
          }),
        ),
      ),
  });

/** @internal */
export const authorized = (
  current: Settings,
): Effect.Effect<Credential, CredentialsError | WatashiFailed, Services> =>
  credential(current).pipe(
    Effect.flatMap(
      Option.match({ onNone: () => Effect.fail(notLoggedIn), onSome: Effect.succeed }),
    ),
  );
