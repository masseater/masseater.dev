import { Array as Arr, Effect, Option, Result } from "effect";
import { SignJWT, exportJWK, generateKeyPair } from "jose";
import { http } from "msw/http";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, test } from "vite-plus/test";

import { CREDENTIAL_BROKER_AUDIENCE } from "#/config/index.ts";

import { JwksUnavailable, refreshJwks } from "./github-jwks.ts";
import type { JwksStore } from "./github-jwks.ts";
import { verify } from "./github-oidc.ts";

/** @hime5 repositories.github-oidc-verify.test.issuer */
const ISSUER = "https://token.actions.githubusercontent.com";

/** @hime5 repositories.github-oidc-verify.test.broker-url */
const BROKER_URL = "https://credentials.masseater.dev/";

/** @hime5 repositories.github-oidc-verify.test.pinned */
const PINNED = "RS256";

/** @hime5 repositories.github-oidc-verify.test.unpinned */
const UNPINNED = "PS256";

/** @hime5 repositories.github-oidc-verify.test.claims */
const CLAIMS = {
  repository_owner: "masseater",
  repository_owner_id: "62135405",
  repository: "masseater/masseater.dev",
  repository_id: "1411948414",
  event_name: "push",
  ref: "refs/heads/main",
  run_id: "1",
  run_attempt: "1",
  workflow_ref: "masseater/masseater.dev/.github/workflows/verify.yml@refs/heads/main",
};

/** @hime5 repositories.github-oidc-verify.test.signer */
type Signer = Readonly<{
  jwk: Readonly<Record<string, unknown>>;
  sign: (claims: Readonly<Record<string, string>>) => Promise<string>;
}>;

const signerOf = (algorithm: string): Effect.Effect<Signer> =>
  Effect.promise(() => generateKeyPair(algorithm)).pipe(
    Effect.flatMap(({ privateKey, publicKey }) =>
      Effect.promise(() => exportJWK(publicKey)).pipe(
        Effect.map((jwk) => ({
          jwk: { ...jwk, kid: algorithm },
          sign: (claims: Readonly<Record<string, string>>) =>
            new SignJWT(claims)
              .setProtectedHeader({ alg: algorithm, kid: algorithm })
              .setIssuer(ISSUER)
              .setAudience(CREDENTIAL_BROKER_AUDIENCE)
              .setIssuedAt()
              .setExpirationTime("5m")
              .sign(privateKey),
        })),
      ),
    ),
  );

/** @hime5 repositories.github-oidc-verify.test.signers */
const signers = Effect.runPromise(
  Effect.all({ pinned: signerOf(PINNED), unpinned: signerOf(UNPINNED) }, { concurrency: 1 }),
);

/** @hime5 repositories.github-oidc-verify.test.jwks-url */
const JWKS_URL = `${ISSUER}/.well-known/jwks`;

/** @hime5 repositories.github-oidc-verify.test.network */
const network = setupServer(
  http.get(JWKS_URL, () =>
    Effect.runPromise(
      Effect.promise(() => signers).pipe(
        Effect.map(({ pinned, unpinned }) => Response.json({ keys: [pinned.jwk, unpinned.jwk] })),
      ),
    ),
  ),
);

beforeAll(() => {
  network.listen({ onUnhandledFrame: "error" });
});

afterEach(() => {
  network.resetHandlers();
});

afterAll(() => {
  network.close();
});

/** @hime5 repositories.github-oidc-verify.test.unavailable */
const UNAVAILABLE = 503;

/** @hime5 repositories.github-oidc-verify.test.one-write */
const ONE_WRITE = 1;

/** @hime5 repositories.github-oidc-verify.test.memory-store */
type MemoryStore = JwksStore & Readonly<{ written: readonly string[] }>;

const valueOf = (values: ReadonlyMap<string, string>, key: string): string | null =>
  Option.getOrNull(Option.fromNullishOr(values.get(key)));

const memoryStore = (): MemoryStore => {
  const written: string[] = [];
  const values = new Map<string, string>();
  return {
    get: (key) => Promise.resolve(valueOf(values, key)),
    put: (key, value): Promise<void> => {
      values.set(key, value);
      written.push(value);
      return Promise.resolve();
    },
    written,
  };
};

const signed = (token: string, store: JwksStore): ReturnType<typeof verify> =>
  verify({
    request: new Request(BROKER_URL, { headers: { authorization: `Bearer ${token}` } }),
    env: { GITHUB_JWKS: store },
  });

const accepts = (token: string, store: JwksStore = memoryStore()): Effect.Effect<boolean> =>
  signed(token, store).pipe(Effect.result, Effect.map(Result.isSuccess));

const unreachable = (): void => {
  network.use(http.get(JWKS_URL, () => new Response("", { status: UNAVAILABLE })));
};

const publishing = (keys: readonly Readonly<Record<string, unknown>>[]): void => {
  network.use(http.get(JWKS_URL, () => Response.json({ keys })));
};

const acceptsEvent = (event: string): Effect.Effect<boolean> =>
  Effect.promise(() => signers).pipe(
    Effect.flatMap(({ pinned }) =>
      Effect.promise(() => pinned.sign({ ...CLAIMS, event_name: event })),
    ),
    Effect.flatMap(accepts),
  );

/** @hime5 repositories.github-oidc-verify.test.trusted */
const TRUSTED = ["push", "schedule", "workflow_dispatch", "repository_dispatch"];

/** @hime5 repositories.github-oidc-verify.test.untrusted */
const UNTRUSTED = [
  "pull_request_target",
  "workflow_run",
  "issue_comment",
  "issues",
  "watch",
  "deployment_status",
];

test("a job on main started by a push, a schedule or a dispatch is accepted", () =>
  Effect.runPromise(
    Effect.gen(function* trusted() {
      const accepted = yield* Effect.forEach(TRUSTED, acceptsEvent, { concurrency: 1 });

      expect(accepted).toStrictEqual(Arr.makeBy(TRUSTED.length, () => true));
    }),
  ));

test("a job on main started by any other event is rejected, including events outsiders can raise", () =>
  Effect.runPromise(
    Effect.gen(function* untrusted() {
      const accepted = yield* Effect.forEach(UNTRUSTED, acceptsEvent, { concurrency: 1 });

      expect(accepted).toStrictEqual(Arr.makeBy(UNTRUSTED.length, () => false));
    }),
  ));

test("a token signed with an algorithm other than RS256 is rejected even when its key is published", () =>
  Effect.runPromise(
    Effect.gen(function* algorithm() {
      const { unpinned } = yield* Effect.promise(() => signers);
      const token = yield* Effect.promise(() => unpinned.sign(CLAIMS));
      const accepted = yield* accepts(token);

      expect(accepted).toBe(false);
    }),
  ));

test("keys kept in the store verify a token while GitHub does not answer", () =>
  Effect.runPromise(
    Effect.gen(function* storedKeys() {
      const { pinned } = yield* Effect.promise(() => signers);
      const store = memoryStore();
      yield* refreshJwks(store);
      unreachable();
      const token = yield* Effect.promise(() => pinned.sign(CLAIMS));
      const accepted = yield* accepts(token, store);

      expect(accepted).toBe(true);
    }),
  ));

test("a key that the store lacks is fetched from GitHub once and kept", () =>
  Effect.runPromise(
    Effect.gen(function* missingKey() {
      const { pinned, unpinned } = yield* Effect.promise(() => signers);
      const store = memoryStore();
      publishing([unpinned.jwk]);
      yield* refreshJwks(store);
      network.resetHandlers();
      const token = yield* Effect.promise(() => pinned.sign(CLAIMS));
      const fetched = yield* accepts(token, store);
      unreachable();
      const kept = yield* accepts(token, store);

      expect({ fetched, kept }).toStrictEqual({ fetched: true, kept: true });
    }),
  ));

test("the hourly refresh writes the keys only when GitHub changed them", () =>
  Effect.runPromise(
    Effect.gen(function* refreshTwice() {
      const store = memoryStore();
      yield* refreshJwks(store);
      yield* refreshJwks(store);

      expect(store.written).toHaveLength(ONE_WRITE);
    }),
  ));

test("without stored keys and without GitHub the broker reports the keys as unavailable, not the token as rejected", () =>
  Effect.runPromise(
    Effect.gen(function* noKeys() {
      const { pinned } = yield* Effect.promise(() => signers);
      unreachable();
      const token = yield* Effect.promise(() => pinned.sign(CLAIMS));
      const failure = yield* signed(token, memoryStore()).pipe(Effect.flip);

      expect(failure).toBeInstanceOf(JwksUnavailable);
    }),
  ));
