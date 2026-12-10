import { Array as Arr, Effect, MutableRef, Record as Rec, Schema, pipe } from "effect";
import { Base64, Hex } from "effect/encoding";
import { http } from "msw/http";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, test } from "vite-plus/test";

import { memoryStore } from "#/api/index.test.support.ts";
import { writeSealed } from "#/api/index.ts";

import type { AgentToken } from "./agent-token.ts";
import { mintAgentToken } from "./github-token.ts";

/** @hime5 repositories.mint-github-token.github-token.agent.test.app-id */
const APP_ID = 1;

/** @hime5 repositories.mint-github-token.github-token.agent.test.installation-id */
const INSTALLATION_ID = 7;

/** @hime5 repositories.mint-github-token.github-token.agent.test.installation */
const INSTALLATION = `https://api.github.com/users/masseater/installation`;

/** @hime5 repositories.mint-github-token.github-token.agent.test.access-tokens */
const ACCESS_TOKENS = `https://api.github.com/app/installations/${String(INSTALLATION_ID)}/access_tokens`;

/** @hime5 repositories.mint-github-token.github-token.agent.test.token */
const TOKEN = "obviously-fake-installation-token";

/** @hime5 repositories.mint-github-token.github-token.agent.test.expires-at */
const EXPIRES_AT = "2026-12-08T04:00:00Z";

/** @hime5 repositories.mint-github-token.github-token.agent.test.unprocessable */
const UNPROCESSABLE = 422;

/** @hime5 repositories.mint-github-token.github-token.agent.test.key-bits */
const KEY_BITS = 2048;

/** @hime5 repositories.mint-github-token.github-token.agent.test.both-modes */
const BOTH_MODES = 2;

/** @hime5 repositories.mint-github-token.github-token.agent.test.allowed-permissions */
const ALLOWED_PERMISSIONS = ["contents", "pull_requests", "metadata"];

/** @hime5 repositories.mint-github-token.github-token.agent.test.network */
const network = setupServer();

beforeAll(() => {
  network.listen({ onUnhandledFrame: "error" });
});

afterEach(() => {
  network.resetHandlers();
});

afterAll(() => {
  network.close();
});

/** @hime5 repositories.mint-github-token.github-token.agent.test.rsa-public-exponent */
const RSA_PUBLIC_EXPONENT = "010001";

const pemOf = (pkcs8: ArrayBuffer): string =>
  `-----BEGIN PRIVATE KEY-----\n${Base64.encode(new Uint8Array(pkcs8))}\n-----END PRIVATE KEY-----\n`;

/** @hime5 repositories.mint-github-token.github-token.agent.test.private-key-pem */
const privateKeyPem: Effect.Effect<string> = Effect.gen(function* generatePem() {
  const exponent = yield* Effect.fromResult(Hex.decode(RSA_PUBLIC_EXPONENT));
  const algorithm: RsaHashedKeyGenParams = {
    name: "RSASSA-PKCS1-v1_5",
    modulusLength: KEY_BITS,
    publicExponent: new Uint8Array(exponent),
    hash: "SHA-256",
  };
  const pair = yield* Effect.promise(() =>
    crypto.subtle.generateKey(algorithm, true, ["sign", "verify"]),
  );
  const pkcs8 = yield* Effect.promise(() => crypto.subtle.exportKey("pkcs8", pair.privateKey));
  return pemOf(pkcs8);
}).pipe(Effect.orDie);

const encodeApp = Schema.encodeEffect(
  Schema.fromJsonString(
    Schema.Struct({ id: Schema.Finite, slug: Schema.String, pem: Schema.String }),
  ),
);

/** @hime5 repositories.mint-github-token.github-token.agent.test.store-with-app */
const storeWithApp = Effect.gen(function* withApp() {
  const store = memoryStore();
  const pem = yield* privateKeyPem;
  const plaintext = yield* encodeApp({ id: APP_ID, slug: "masseater-manager", pem });
  yield* writeSealed({ env: store.env, name: "app", plaintext });
  return store.env;
}).pipe(Effect.orDie);

/** @hime5 repositories.mint-github-token.github-token.agent.test.installation-response */
const installation = {
  id: INSTALLATION_ID,
  repository_selection: "all",
  access_tokens_url: ACCESS_TOKENS,
  repositories_url: "https://api.github.com/installation/repositories",
  html_url: "https://github.com/settings/installations/7",
  app_id: APP_ID,
  target_id: APP_ID,
  target_type: "User",
  permissions: {},
  events: [],
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
  app_slug: "masseater-manager",
};

/** @hime5 repositories.github-token.agent.test.token-request-body */
const TokenRequestBody = Schema.Struct({
  permissions: Schema.Record(Schema.String, Schema.String),
  repositories: Schema.String.pipe(Schema.Array, Schema.optionalKey),
});

type TokenBody = typeof TokenRequestBody.Type;

const decodeBody = Schema.decodeUnknownEffect(TokenRequestBody);

const answering = (answer: (body: TokenBody) => Response): MutableRef.MutableRef<TokenBody[]> => {
  const seen = MutableRef.make<TokenBody[]>([]);
  network.use(
    http.get(INSTALLATION, () => Response.json(installation)),
    http.post(ACCESS_TOKENS, ({ request }) =>
      Effect.runPromise(
        Effect.promise(() => request.json()).pipe(
          Effect.flatMap(decodeBody),
          Effect.tap((body) => Effect.sync(() => MutableRef.update(seen, Arr.append(body)))),
          Effect.map(answer),
          Effect.orDie,
        ),
      ),
    ),
  );
  return seen;
};

const issuedToken = (): Response => Response.json({ token: TOKEN, expires_at: EXPIRES_AT });

const mint = (request: unknown): Effect.Effect<AgentToken> =>
  storeWithApp.pipe(
    Effect.flatMap((env) => Effect.promise(() => mintAgentToken({ env, request }))),
  );

test("write はその 1 リポジトリだけに contents と pull_requests の書き込みを付けたトークンを返す", () =>
  Effect.runPromise(
    Effect.gen(function* write() {
      const seen = answering(issuedToken);
      const token = yield* mint({ repository: "masseater.dev", mode: "write" });

      expect(token).toStrictEqual({
        status: "ok",
        repository: "masseater.dev",
        mode: "write",
        token: TOKEN,
        expiresAt: EXPIRES_AT,
      });
      expect(MutableRef.get(seen)).toStrictEqual([
        {
          permissions: { contents: "write", pull_requests: "write", metadata: "read" },
          repositories: ["masseater.dev"],
        },
      ]);
    }),
  ));

test("read は 3 つの権限をすべて読み取りにする", () =>
  Effect.runPromise(
    Effect.gen(function* read() {
      const seen = answering(issuedToken);
      const token = yield* mint({ repository: "masseater.dev", mode: "read" });

      expect(token.status).toBe("ok");
      expect(MutableRef.get(seen)).toStrictEqual([
        {
          permissions: { contents: "read", pull_requests: "read", metadata: "read" },
          repositories: ["masseater.dev"],
        },
      ]);
    }),
  ));

test("どちらのモードでも contents、pull_requests、metadata 以外の権限を求めない", () =>
  Effect.runPromise(
    Effect.gen(function* onlyThree() {
      const seen = answering(issuedToken);
      yield* mint({ repository: "masseater.dev", mode: "read" });
      yield* mint({ repository: "masseater.dev", mode: "write" });
      const extra = pipe(
        MutableRef.get(seen),
        Arr.flatMap(({ permissions }) => Rec.keys(permissions)),
        Arr.filter((name) => !Arr.contains(ALLOWED_PERMISSIONS, name)),
      );

      expect(MutableRef.get(seen)).toHaveLength(BOTH_MODES);
      expect(extra).toStrictEqual([]);
    }),
  ));

test("App が入っていないリポジトリを GitHub が断ると failed を返す", () =>
  Effect.runPromise(
    Effect.gen(function* refused() {
      answering(() =>
        Response.json(
          {
            message:
              "There is at least one repository that does not exist or is not accessible to the parent installation.",
          },
          { status: UNPROCESSABLE },
        ),
      );
      const token = yield* mint({ repository: "no-such-repository", mode: "write" });

      expect(token.status).toBe("failed");
    }),
  ));

test("所有者付きの名前、空の名前、知らないモードはトークンを作らず failed を返す", () =>
  Effect.runPromise(
    Effect.gen(function* invalid() {
      const seen = answering(issuedToken);
      const tokens = yield* Effect.all(
        [
          mint({ repository: "masseater/masseater.dev", mode: "write" }),
          mint({ repository: "", mode: "write" }),
          mint({ repository: "masseater.dev", mode: "admin" }),
        ],
        { concurrency: 1 },
      );

      expect(
        pipe(
          tokens,
          Arr.map(({ status }) => status),
        ),
      ).toStrictEqual(["failed", "failed", "failed"]);
      expect(MutableRef.get(seen)).toStrictEqual([]);
    }),
  ));

test("App が保管されていなければ GitHub に問い合わせず failed を返す", () =>
  Effect.runPromise(
    Effect.gen(function* missing() {
      const seen = answering(issuedToken);
      const token = yield* Effect.promise(() =>
        mintAgentToken({
          env: memoryStore().env,
          request: { repository: "masseater.dev", mode: "write" },
        }),
      );

      expect(token.status).toBe("failed");
      expect(MutableRef.get(seen)).toStrictEqual([]);
    }),
  ));
