import { Array as Arr, Effect, MutableRef, Option, Record as Rec, Schema, pipe } from "effect";
import { Base64, Hex } from "effect/encoding";
import { http } from "msw/http";
import { setupServer } from "msw/node";
import type { TestContext } from "vite-plus/test";
import { afterAll, afterEach, beforeAll, expect, test } from "vite-plus/test";

import { writeSealed } from "#/api/index.ts";
import type { AppStoreEnv } from "#/api/index.ts";
import { AGENT_PERMISSIONS } from "#/credential/index.ts";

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

/** @hime5 repositories.mint-github-token.github-token.agent.test.app-permissions */
const APP_PERMISSIONS: Readonly<Record<string, string>> = AGENT_PERMISSIONS.write;

/** @hime5 repositories.mint-github-token.github-token.agent.test.write-only-permissions */
const WRITE_ONLY_PERMISSIONS = ["workflows"];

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

const storeWithApp = (appStore: TestContext["appStore"]): Effect.Effect<AppStoreEnv> =>
  Effect.gen(function* withApp() {
    const store = appStore();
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

const answering = (
  answer: (body: TokenBody) => Response,
  granted: Readonly<Record<string, string>> = APP_PERMISSIONS,
): MutableRef.MutableRef<TokenBody[]> => {
  const seen = MutableRef.make<TokenBody[]>([]);
  network.use(
    http.get(INSTALLATION, () => Response.json({ ...installation, permissions: granted })),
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

const mint = (appStore: TestContext["appStore"], request: unknown): Effect.Effect<AgentToken> =>
  storeWithApp(appStore).pipe(
    Effect.flatMap((env) => Effect.promise(() => mintAgentToken({ env, request }))),
  );

test("write はその 1 リポジトリだけに GitHub App の全権限を付けたトークンを返す", ({ appStore }) =>
  Effect.runPromise(
    Effect.gen(function* write() {
      const seen = answering(issuedToken);
      const token = yield* mint(appStore, { repository: "masseater.dev", mode: "write" });

      expect(token).toStrictEqual({
        status: "ok",
        repository: "masseater.dev",
        mode: "write",
        token: TOKEN,
        expiresAt: EXPIRES_AT,
      });
      expect(MutableRef.get(seen)).toStrictEqual([
        { permissions: APP_PERMISSIONS, repositories: ["masseater.dev"] },
      ]);
    }),
  ));

test("read は読み取りのある権限をすべて読み取りで求め、書き込み専用の権限は求めない", ({
  appStore,
}) =>
  Effect.runPromise(
    Effect.gen(function* read() {
      const seen = answering(issuedToken);
      const token = yield* mint(appStore, { repository: "masseater.dev", mode: "read" });

      expect(token.status).toBe("ok");
      expect(MutableRef.get(seen)).toStrictEqual([
        { permissions: AGENT_PERMISSIONS.read, repositories: ["masseater.dev"] },
      ]);
      expect(
        pipe(
          MutableRef.get(seen),
          Arr.flatMap(({ permissions }) => Rec.toEntries(permissions)),
          Arr.filter(
            ([name, level]) => level !== "read" || Arr.contains(WRITE_ONLY_PERMISSIONS, name),
          ),
        ),
      ).toStrictEqual([]);
    }),
  ));

test("どちらのモードでも GitHub App が持つ権限より広くは求めない", ({ appStore }) =>
  Effect.runPromise(
    Effect.gen(function* withinApp() {
      const seen = answering(issuedToken);
      yield* mint(appStore, { repository: "masseater.dev", mode: "read" });
      yield* mint(appStore, { repository: "masseater.dev", mode: "write" });
      const extra = pipe(
        MutableRef.get(seen),
        Arr.flatMap(({ permissions }) => Rec.toEntries(permissions)),
        Arr.filter(
          ([name, level]) =>
            !pipe(
              Rec.get(APP_PERMISSIONS, name),
              Option.exists((allowed) => allowed === "write" || allowed === level),
            ),
        ),
      );

      expect(MutableRef.get(seen)).toHaveLength(BOTH_MODES);
      expect(extra).toStrictEqual([]);
    }),
  ));

test("インストールがまだ認めていない権限があれば、その権限を挙げた failed を返し GitHub にトークンを求めない", ({
  appStore,
}) =>
  Effect.runPromise(
    Effect.gen(function* ungranted() {
      const seen = answering(issuedToken, {
        ...Rec.remove(APP_PERMISSIONS, "issues"),
        actions: "read",
      });
      const token = yield* mint(appStore, { repository: "masseater.dev", mode: "write" });

      expect(token.status).toBe("failed");
      expect(token.status === "failed" && token.message).toContain("actions:write, issues:write");
      expect(MutableRef.get(seen)).toStrictEqual([]);
    }),
  ));

test("App が入っていないリポジトリを GitHub が断ると failed を返す", ({ appStore }) =>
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
      const token = yield* mint(appStore, { repository: "no-such-repository", mode: "write" });

      expect(token.status).toBe("failed");
    }),
  ));

test("所有者付きの名前、空の名前、知らないモードはトークンを作らず failed を返す", ({ appStore }) =>
  Effect.runPromise(
    Effect.gen(function* invalid() {
      const seen = answering(issuedToken);
      const tokens = yield* Effect.all(
        [
          mint(appStore, { repository: "masseater/masseater.dev", mode: "write" }),
          mint(appStore, { repository: "", mode: "write" }),
          mint(appStore, { repository: "masseater.dev", mode: "admin" }),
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

test("App が保管されていなければ GitHub に問い合わせず failed を返す", ({ appStore }) =>
  Effect.runPromise(
    Effect.gen(function* missing() {
      const seen = answering(issuedToken);
      const token = yield* Effect.promise(() =>
        mintAgentToken({
          env: appStore().env,
          request: { repository: "masseater.dev", mode: "write" },
        }),
      );

      expect(token.status).toBe("failed");
      expect(MutableRef.get(seen)).toStrictEqual([]);
    }),
  ));
