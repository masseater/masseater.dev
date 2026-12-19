import { Array as Arr, Effect, Record, Result, pipe } from "effect";
import { SignJWT, exportJWK, generateKeyPair } from "jose";
import { http } from "msw/http";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, test } from "vite-plus/test";

import type { AppStoreEnv } from "#/api/index.ts";
import { CREDENTIAL_BROKER_AUDIENCE } from "#/config/index.ts";

import { JwksUnavailable, refreshJwks } from "./github-jwks.ts";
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

type Prepared = ReturnType<AppStoreEnv["GITHUB_APP"]["prepare"]>;

type Bound = ReturnType<Prepared["bind"]>;

/** @hime5 repositories.github-oidc-verify.test.counted-store */
type CountedStore = Readonly<{ env: AppStoreEnv; writes: readonly string[] }>;

const countingRuns = (bound: Bound, record: () => void): Bound => ({
  first: (column) => bound.first(column),
  run: (): Promise<unknown> => {
    record();
    return bound.run();
  },
});

const counted = (env: AppStoreEnv): CountedStore => {
  const writes: string[] = [];
  const record = (): void => {
    writes.push("run");
  };
  const prepare = (query: string): Prepared => {
    const prepared = env.GITHUB_APP.prepare(query);
    return { bind: (...values) => countingRuns(prepared.bind(...values), record) };
  };
  return { env: { ...env, GITHUB_APP: { prepare } }, writes };
};

const signed = (token: string, env: AppStoreEnv): ReturnType<typeof verify> =>
  verify({
    request: new Request(BROKER_URL, { headers: { authorization: `Bearer ${token}` } }),
    env,
  });

const accepts = (token: string, env: AppStoreEnv): Effect.Effect<boolean> =>
  signed(token, env).pipe(Effect.result, Effect.map(Result.isSuccess));

const unreachable = (): void => {
  network.use(http.get(JWKS_URL, () => new Response("", { status: UNAVAILABLE })));
};

const publishing = (keys: readonly Readonly<Record<string, unknown>>[]): void => {
  network.use(http.get(JWKS_URL, () => Response.json({ keys })));
};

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

/** @hime5 repositories.github-oidc-verify.test.forged */
const FORGED = {
  repository_owner: "masseater-fork",
  repository_owner_id: "1",
  ref: "refs/heads/feature",
};

/** @hime5 repositories.github-oidc-verify.test.claim */
type Claim = keyof typeof FORGED;

/** @hime5 repositories.github-oidc-verify.test.attempt */
type Attempt = Readonly<{ forged: readonly Claim[]; event: string }>;

/** @hime5 repositories.github-oidc-verify.test.forgeries */
const FORGERIES: readonly (readonly Claim[])[] = [
  [],
  ["repository_owner"],
  ["repository_owner_id"],
  ["ref"],
  ["repository_owner", "repository_owner_id"],
  ["repository_owner", "ref"],
  ["repository_owner_id", "ref"],
  ["repository_owner", "repository_owner_id", "ref"],
];

/** @hime5 repositories.github-oidc-verify.test.attempts */
const ATTEMPTS: readonly Attempt[] = pipe(
  FORGERIES,
  Arr.flatMap((forged) =>
    pipe(
      [...TRUSTED, ...UNTRUSTED],
      Arr.map((event) => ({ forged, event })),
    ),
  ),
);

const claimsOf = ({ forged, event }: Attempt): Readonly<Record<string, string>> => ({
  ...CLAIMS,
  ...Record.fromEntries(
    pipe(
      forged,
      Arr.map((key): readonly [string, string] => [key, FORGED[key]]),
    ),
  ),
  event_name: event,
});

const acceptsAttempt =
  (env: AppStoreEnv) =>
  (attempt: Attempt): Effect.Effect<boolean> =>
    Effect.promise(() => signers).pipe(
      Effect.flatMap(({ pinned }) => Effect.promise(() => pinned.sign(claimsOf(attempt)))),
      Effect.flatMap((token) => accepts(token, env)),
    );

const trustworthy = ({ forged, event }: Attempt): boolean =>
  Arr.isReadonlyArrayEmpty(forged) && TRUSTED.includes(event);

test("a token is accepted exactly when its owner, owner id and ref are masseater's main and a trusted event started its job", ({
  appStore,
}) =>
  Effect.runPromise(
    Effect.gen(function* everyAttempt() {
      const { env } = appStore();
      yield* refreshJwks(env);
      const accepted = yield* Effect.forEach(ATTEMPTS, acceptsAttempt(env), { concurrency: 1 });

      expect(accepted).toStrictEqual(pipe(ATTEMPTS, Arr.map(trustworthy)));
    }),
  ));

test("a token signed with an algorithm other than RS256 is rejected even when its key is published", ({
  appStore,
}) =>
  Effect.runPromise(
    Effect.gen(function* algorithm() {
      const { unpinned } = yield* Effect.promise(() => signers);
      const token = yield* Effect.promise(() => unpinned.sign(CLAIMS));
      const accepted = yield* accepts(token, appStore().env);

      expect(accepted).toBe(false);
    }),
  ));

test("keys kept in the store verify a token while GitHub does not answer", ({ appStore }) =>
  Effect.runPromise(
    Effect.gen(function* storedKeys() {
      const { pinned } = yield* Effect.promise(() => signers);
      const { env } = appStore();
      yield* refreshJwks(env);
      unreachable();
      const token = yield* Effect.promise(() => pinned.sign(CLAIMS));
      const accepted = yield* accepts(token, env);

      expect(accepted).toBe(true);
    }),
  ));

test("a key that the store lacks is fetched from GitHub once and kept", ({ appStore }) =>
  Effect.runPromise(
    Effect.gen(function* missingKey() {
      const { pinned, unpinned } = yield* Effect.promise(() => signers);
      const { env } = appStore();
      publishing([unpinned.jwk]);
      yield* refreshJwks(env);
      network.resetHandlers();
      const token = yield* Effect.promise(() => pinned.sign(CLAIMS));
      const fetched = yield* accepts(token, env);
      unreachable();
      const kept = yield* accepts(token, env);

      expect({ fetched, kept }).toStrictEqual({ fetched: true, kept: true });
    }),
  ));

test("the hourly refresh writes the keys only when GitHub changed them", ({ appStore }) =>
  Effect.runPromise(
    Effect.gen(function* refreshTwice() {
      const store = counted(appStore().env);
      yield* refreshJwks(store.env);
      yield* refreshJwks(store.env);

      expect(store.writes).toHaveLength(ONE_WRITE);
    }),
  ));

test("without stored keys and without GitHub the broker reports the keys as unavailable, not the token as rejected", ({
  appStore,
}) =>
  Effect.runPromise(
    Effect.gen(function* noKeys() {
      const { pinned } = yield* Effect.promise(() => signers);
      unreachable();
      const token = yield* Effect.promise(() => pinned.sign(CLAIMS));
      const failure = yield* signed(token, appStore().env).pipe(Effect.flip);

      expect(failure).toBeInstanceOf(JwksUnavailable);
    }),
  ));
