import { makeD1, makeR2 } from "@r_masseater/kelvorin";
import {
  Array as Arr,
  Effect,
  MutableHashMap,
  MutableRef,
  Number as Num,
  Option,
  String as Str,
  pipe,
} from "effect";
import { Base64Url } from "effect/encoding";

import { withCacheStore } from "./cache-store.ts";
import type {
  CacheStore,
  Limiter,
  ObjectStore,
  ResponseStore,
  StoredObject,
} from "./cache-store.ts";
import { malformed } from "./malformed.ts";
import type { VerifyToken } from "./token.ts";

/** @hime5 task-cache.vitest-setup.namespace */
const NAMESPACE = "repository";

/** @hime5 task-cache.vitest-setup.far-future */
const FAR_FUTURE = 4_102_444_800;

/** @hime5 task-cache.vitest-setup.header */
const HEADER = Base64Url.encode('{"alg":"RS256","typ":"JWT"}');

/** @hime5 task-cache.vitest-setup.signature */
const SIGNATURE = Base64Url.encode("signature");

const tokenFor = (subject: string): string =>
  `${HEADER}.${Base64Url.encode(`{"exp":${String(FAR_FUTURE)},"sub":"${subject}"}`)}.${SIGNATURE}`;

/** @hime5 task-cache.vitest-setup.ci-token */
const CI_TOKEN = tokenFor("ci-run");

/** @hime5 task-cache.vitest-setup.private-ci-token */
const PRIVATE_CI_TOKEN = tokenFor("private-ci-run");

/** @hime5 task-cache.vitest-setup.branch-ci-token */
const BRANCH_CI_TOKEN = tokenFor("branch-ci-run");

/** @hime5 task-cache.vitest-setup.comment-ci-token */
const COMMENT_CI_TOKEN = tokenFor("comment-ci-run");

/** @hime5 task-cache.vitest-setup.storing-events */
const STORING_EVENTS = ["schedule", "workflow_dispatch", "repository_dispatch"] as const;

const eventToken = (event: string): string => tokenFor(`${event}-ci-run`);

/** @hime5 task-cache.vitest-setup.main-run */
const MAIN_RUN = { repository_visibility: "public", ref: "refs/heads/main" };

/** @hime5 task-cache.vitest-setup.runs */
const RUNS = new Map<string, Readonly<Record<string, string>>>([
  [CI_TOKEN, MAIN_RUN],
  [COMMENT_CI_TOKEN, { ...MAIN_RUN, event_name: "issue_comment" }],
  ...pipe(
    STORING_EVENTS,
    Arr.map((event): [string, Readonly<Record<string, string>>] => [
      eventToken(event),
      { ...MAIN_RUN, event_name: event },
    ]),
  ),
  [PRIVATE_CI_TOKEN, { repository_visibility: "private", ref: "refs/heads/main" }],
  [BRANCH_CI_TOKEN, { repository_visibility: "public", ref: "refs/heads/feature" }],
]);

const verifyToken: VerifyToken = ({ token, audience }) => {
  const run = pipe(
    Option.fromNullishOr(RUNS.get(token)),
    Option.filter(() => Str.endsWith(`/projects/${NAMESPACE}`)(audience)),
  );
  return Option.match(run, {
    onNone: () => Effect.fail(malformed(new Error("invalid token"))),
    onSome: (found) =>
      Effect.succeed({
        payload: {
          repository: `masseater/${NAMESPACE}`,
          repository_owner_id: "62135405",
          event_name: "push",
          ...found,
        },
      }),
  });
};

/** @hime5 task-cache.vitest-setup.database */
const database = makeD1({
  migrations: new URL("../drizzle", import.meta.url).href,
  tables: ["entries", "public_namespaces", "spending"],
});

/** @hime5 task-cache.vitest-setup.objects */
const objects = makeR2();

/** @hime5 task-cache.vitest-setup.flooded */
const flooded = MutableRef.make(false);

/** @hime5 task-cache.vitest-setup.limiter */
const LIMITER: Limiter = {
  limit: () => Promise.resolve({ success: !MutableRef.get(flooded) }),
};

/** @hime5 task-cache.vitest-setup.answers */
const answers = MutableHashMap.empty<string, Uint8Array<ArrayBuffer>>();

/** @hime5 task-cache.vitest-setup.responses */
const RESPONSES: ResponseStore = {
  match: (url) => Effect.sync(() => MutableHashMap.get(answers, url)),
  put: (url, body) =>
    Effect.sync(() => {
      MutableHashMap.set(answers, url, body);
    }),
};

/** @hime5 task-cache.vitest-setup.readable */
type Readable = Readonly<{ arrayBuffer: () => Promise<ArrayBuffer> }>;

const storedOf = (object: Readable): Effect.Effect<StoredObject> =>
  Effect.promise(() => object.arrayBuffer()).pipe(
    Effect.map((bytes) => ({
      body: new Blob([bytes]).stream(),
      arrayBuffer: () => Promise.resolve(bytes),
    })),
  );

const readObject = (object: Readable | null): Effect.Effect<StoredObject | null> =>
  pipe(
    Option.fromNullishOr(object),
    Option.map(storedOf),
    Effect.transposeOption,
    Effect.map(Option.getOrNull),
  );

/** @hime5 task-cache.vitest-setup.bucket */
const bucket = objects.bucket.pipe(
  Effect.map((found): ObjectStore => ({
    get: (key, options) =>
      Effect.runPromise(
        Effect.promise(() => found.get(key, options)).pipe(Effect.flatMap(readObject)),
      ),
    put: (key, value) => found.put(key, value),
    delete: (keys) => found.delete([...keys]),
  })),
);

/** @hime5 task-cache.vitest-setup.bindings */
const bindings = Effect.all(
  { DB: database.database, BUCKET: bucket },
  { concurrency: "unbounded" },
);

const withStore = <Success, Failure>(
  effect: Effect.Effect<Success, Failure, CacheStore>,
): Effect.Effect<Success, Failure> =>
  bindings.pipe(
    Effect.flatMap((found) => effect.pipe(withCacheStore({ ...found, LIMITER, RESPONSES }))),
  );

const { objectCount } = objects;

/** @hime5 task-cache.vitest-setup.object-reads-spent */
const objectReadsSpent: Effect.Effect<number> = database.database.pipe(
  Effect.flatMap((db) =>
    Effect.promise(() =>
      db.prepare("SELECT used FROM spending WHERE kind = 'object_reads'").all<{ used: number }>(),
    ),
  ),
  Effect.map(({ results }) =>
    pipe(
      results,
      Arr.map(({ used }) => used),
      Num.sumAll,
    ),
  ),
);

/** @hime5 task-cache.vitest-setup.answer-count */
const answerCount: Effect.Effect<number> = Effect.sync(() => MutableHashMap.size(answers));

/** @hime5 task-cache.vitest-setup.flood */
const flood: Effect.Effect<void> = Effect.sync(() => {
  MutableRef.set(flooded, true);
});

/** @hime5 task-cache.vitest-setup.reset-stores */
const resetStores = Effect.all([database.resetDatabase, objects.resetBucket], {
  concurrency: "unbounded",
}).pipe(
  Effect.andThen(
    Effect.sync(() => {
      MutableRef.set(flooded, false);
      MutableHashMap.clear(answers);
    }),
  ),
);

/** @hime5 task-cache.vitest-setup.task-cache */
const environment = {
  NAMESPACE,
  CI_TOKEN,
  PRIVATE_CI_TOKEN,
  BRANCH_CI_TOKEN,
  COMMENT_CI_TOKEN,
  STORING_EVENTS,
  eventToken,
  verifyToken,
  withStore,
  objectCount,
  objectReadsSpent,
  answerCount,
  flood,
  resetStores,
} as const;

declare global {
  var taskCache: typeof environment;
}

globalThis.taskCache = environment;
