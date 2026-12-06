import { Array as Arr, Effect, Option, pipe } from "effect";
import { SignJWT, exportJWK, generateKeyPair } from "jose";
import type { JWTVerifyGetKey } from "jose";
import { expect, test } from "vite-plus/test";

import { refusal } from "./access-guard.ts";
import type { AccessSettings, Arrival } from "./access-guard.ts";

const TEAM = "team.cloudflareaccess.com";

const SETTINGS: AccessSettings = { teamDomain: TEAM, audience: "app-aud" };

const HOST = "app.example.com";

const signer = Effect.promise(() => generateKeyPair("RS256"));

const signed = (privateKey: CryptoKey, audience: string): Effect.Effect<string> =>
  Effect.promise(() =>
    new SignJWT({})
      .setProtectedHeader({ alg: "RS256", kid: "key" })
      .setIssuer(`https://${TEAM}`)
      .setAudience(audience)
      .setExpirationTime("5m")
      .sign(privateKey),
  );

const keysFrom = (publicKey: CryptoKey): Effect.Effect<JWTVerifyGetKey> =>
  Effect.promise(() => exportJWK(publicKey)).pipe(
    Effect.map(
      (jwk): JWTVerifyGetKey =>
        () =>
          Promise.resolve({ ...jwk, alg: "RS256" }),
    ),
  );

const arrival = (host: string, token: Option.Option<string>): Arrival => ({ host, token });

test("a request through Access with a token for this app passes", () =>
  Effect.gen(function* passed() {
    const { privateKey, publicKey } = yield* signer;
    const keys = yield* keysFrom(publicKey);
    const tokens = yield* Effect.all([signed(privateKey, "app-aud"), signed(privateKey, "other")], {
      concurrency: "unbounded",
    });
    const reasons = yield* Effect.all(
      pipe(
        tokens,
        Arr.map((token) =>
          refusal(arrival(HOST, Option.some(token)), Option.some(SETTINGS), () => keys),
        ),
      ),
      { concurrency: "unbounded" },
    );

    expect(pipe(reasons, Arr.map(Option.isSome))).toStrictEqual([false, true]);
  }).pipe(Effect.runPromise));

const MISSING_TOKEN = arrival(HOST, Option.none());

const SOME_TOKEN = arrival(HOST, Option.some("token"));

const LOCAL = arrival("localhost:5173", Option.none());

const NO_SETTINGS = Option.none<AccessSettings>();

const WITH_SETTINGS = Option.some(SETTINGS);

test("a private app refuses a request without a token or without Access settings", () =>
  Effect.gen(function* refused() {
    const { publicKey } = yield* signer;
    const keys = yield* keysFrom(publicKey);
    const keysOf = (): JWTVerifyGetKey => keys;
    const reasons = yield* Effect.all(
      [
        refusal(MISSING_TOKEN, WITH_SETTINGS, keysOf),
        refusal(SOME_TOKEN, NO_SETTINGS, keysOf),
        refusal(LOCAL, NO_SETTINGS, keysOf),
      ],
      { concurrency: "unbounded" },
    );

    expect(pipe(reasons, Arr.map(Option.isSome))).toStrictEqual([true, true, false]);
  }).pipe(Effect.runPromise));
