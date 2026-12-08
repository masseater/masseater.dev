import { createToken } from "@distilled.cloud/cloudflare/accounts";
import type { CreateTokenError } from "@distilled.cloud/cloudflare/accounts";
import { Credentials, apiTokenCredentials } from "@distilled.cloud/cloudflare/Credentials";
import { Effect, Exit, Redacted, Schema } from "effect";
import { HttpClient, HttpClientResponse } from "effect/http";
import type { HttpClientRequest } from "effect/http";
import { expect, test } from "vite-plus/test";

import { issuedToken } from "./issued-token.ts";
import type { TokenValueMissing } from "./issued-token.ts";

/** @hime5 repositories.issued-token.test.token-value */
const TOKEN_VALUE = "fake-issued-token-value";

const encodeJson = Schema.encodeOption(Schema.fromJsonString(Schema.Unknown));

/** @hime5 repositories.issued-token.test.root */
const ROOT = apiTokenCredentials({ apiToken: Redacted.make("fake-root-token") });

const answering =
  (result: Readonly<Record<string, unknown>>) =>
  (
    request: HttpClientRequest.HttpClientRequest,
  ): Effect.Effect<HttpClientResponse.HttpClientResponse> =>
    Effect.succeed(
      HttpClientResponse.fromWeb(
        request,
        Response.json({ success: true, errors: [], messages: [], result }),
      ),
    );

const issuedFrom = (
  result: Readonly<Record<string, unknown>>,
): Effect.Effect<string, CreateTokenError | TokenValueMissing> => {
  const client = HttpClient.make(answering(result));
  return createToken({ accountId: "fake-account", name: "fake", policies: [] }).pipe(
    Effect.flatMap(issuedToken),
    Effect.provideService(HttpClient.HttpClient, client),
    Effect.provideService(Credentials, Effect.succeed(ROOT)),
  );
};

test("CI に渡すトークンは Cloudflare が作った値そのもので、<redacted> ではない", () =>
  Effect.runPromise(
    Effect.gen(function* plainValue() {
      const token = yield* issuedFrom({ id: "fake-id", value: TOKEN_VALUE });

      expect(encodeJson({ token })).toStrictEqual(encodeJson({ token: TOKEN_VALUE }));
    }),
  ));

test("値の無いトークンが返ったら、空のトークンを渡さずに失敗する", () =>
  Effect.runPromise(
    Effect.gen(function* missingValue() {
      const exit = yield* Effect.exit(issuedFrom({ id: "fake-id" }));

      expect(Exit.isFailure(exit)).toBe(true);
    }),
  ));
