import { Array as Arr, Effect, Option, Ref, Schema, String as Str, pipe } from "effect";
import type { DefaultBodyType, StrictRequest } from "msw";
import { http } from "msw/http";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, test, vi } from "vite-plus/test";

import { unarchive, updateRepository } from "./github-repositories.ts";
import type { RepositorySettingsProps } from "./github-repositories.ts";

/** @hime5 repositories.github-repositories.test.api */
const API = "https://api.github.com";

/** @hime5 repositories.github-repositories.test.repository */
const REPOSITORY = "/repos/masseater/site";

/** @hime5 repositories.github-repositories.test.no-content */
const NO_CONTENT = 204;

/** @hime5 repositories.github-repositories.test.public */
const PUBLIC: RepositorySettingsProps = {
  owner: "masseater",
  name: "site",
  allowUpdateBranch: true,
  squashMergeCommitTitle: "PR_TITLE",
  secretScanning: true,
  actionsCreatePullRequests: true,
  collaboratorPullRequests: true,
  vulnerabilityReporting: true,
  issues: false,
};

/** @hime5 repositories.github-repositories.test.private */
const PRIVATE: RepositorySettingsProps = {
  ...PUBLIC,
  secretScanning: false,
  collaboratorPullRequests: false,
  vulnerabilityReporting: false,
};

/** @hime5 repositories.github-repositories.test.call */
type Call = Readonly<{ route: string; body: string }>;

/** @hime5 repositories.github-repositories.test.update */
const Update = Schema.fromJsonString(
  Schema.Struct({
    pull_request_creation_policy: Schema.optionalKey(Schema.String),
    squash_merge_commit_title: Schema.optionalKey(Schema.String),
    has_issues: Schema.optionalKey(Schema.Boolean),
  }),
);

/** @hime5 repositories.github-repositories.test.network */
const network = setupServer();

beforeAll(() => {
  vi.stubEnv("GITHUB_TOKEN", "obviously-fake-token");
  network.listen({ onUnhandledFrame: "error" });
});

afterEach(() => {
  network.resetHandlers();
});

afterAll(() => {
  vi.unstubAllEnvs();
  network.close();
});

const answer = (url: string): Response => {
  if (Str.endsWith("/private-vulnerability-reporting")(url)) {
    return new Response(Option.getOrNull(Option.none()), { status: NO_CONTENT });
  }
  return Response.json({});
};

const callsFor = (settings: RepositorySettingsProps): Effect.Effect<readonly Call[]> =>
  Effect.gen(function* apply() {
    const calls = yield* Ref.make<readonly Call[]>([]);
    const context = yield* Effect.context();
    const record = (request: StrictRequest<DefaultBodyType>): Promise<Response> => {
      const route = `${request.method} ${new URL(request.url).pathname}`;
      const answered = answer(request.url);
      return Effect.runPromiseWith(context)(
        Effect.promise(() => request.text()).pipe(
          Effect.flatMap((body) => Ref.update(calls, Arr.append({ route, body }))),
          Effect.as(answered),
        ),
      );
    };
    network.use(http.all(`${API}/*`, ({ request }) => record(request)));
    yield* updateRepository(settings);
    return yield* Ref.get(calls);
  });

const updateOf = (calls: readonly Call[]): Option.Option<typeof Update.Type> =>
  pipe(
    calls,
    Arr.findFirst(({ route }) => route === `PATCH ${REPOSITORY}`),
    Option.flatMap(({ body }) => Schema.decodeOption(Update)(body)),
  );

const policyOf = (calls: readonly Call[]): Option.Option<string> =>
  pipe(
    updateOf(calls),
    Option.flatMapNullishOr((update) => update.pull_request_creation_policy),
  );

const squashTitleOf = (calls: readonly Call[]): Option.Option<string> =>
  pipe(
    updateOf(calls),
    Option.flatMapNullishOr((update) => update.squash_merge_commit_title),
  );

const issuesOf = (calls: readonly Call[]): Option.Option<boolean> =>
  pipe(
    updateOf(calls),
    Option.flatMapNullishOr((update) => update.has_issues),
  );

const routesOf = (calls: readonly Call[]): readonly string[] =>
  pipe(
    calls,
    Arr.map(({ route }) => route),
  );

test("public repositories take pull requests from collaborators only and receive private vulnerability reports", () =>
  Effect.runPromise(
    Effect.gen(function* open() {
      const calls = yield* callsFor(PUBLIC);

      expect(policyOf(calls)).toStrictEqual(Option.some("collaborators_only"));
      expect(routesOf(calls)).toStrictEqual([
        `PATCH ${REPOSITORY}`,
        `PUT ${REPOSITORY}/actions/permissions/workflow`,
        `PUT ${REPOSITORY}/private-vulnerability-reporting`,
      ]);
    }),
  ));

test("private repositories keep their pull request policy and are not asked for vulnerability reporting", () =>
  Effect.runPromise(
    Effect.gen(function* closed() {
      const calls = yield* callsFor(PRIVATE);

      expect(policyOf(calls)).toStrictEqual(Option.none());
      expect(routesOf(calls)).toStrictEqual([
        `PATCH ${REPOSITORY}`,
        `PUT ${REPOSITORY}/actions/permissions/workflow`,
      ]);
    }),
  ));

test("squash merges take the pull request title that the up-to-date check validated", () =>
  Effect.runPromise(
    Effect.gen(function* squashed() {
      const calls = yield* callsFor(PRIVATE);

      expect(squashTitleOf(calls)).toStrictEqual(Option.some("PR_TITLE"));
    }),
  ));

test("only the repository that collects issues keeps the issue tracker", () =>
  Effect.runPromise(
    Effect.gen(function* tracked() {
      const closed = yield* callsFor(PUBLIC);
      const open = yield* callsFor({ ...PUBLIC, issues: true });

      expect(issuesOf(closed)).toStrictEqual(Option.some(false));
      expect(issuesOf(open)).toStrictEqual(Option.some(true));
    }),
  ));

/** @hime5 repositories.github-repositories.test.revived-id */
const REVIVED_ID = 1;

/** @hime5 repositories.github-repositories.test.resting-id */
const RESTING_ID = 2;

/** @hime5 repositories.github-repositories.test.active-id */
const ACTIVE_ID = 3;

/** @hime5 repositories.github-repositories.test.listed */
const LISTED = {
  total_count: ACTIVE_ID,
  repositories: [
    {
      id: REVIVED_ID,
      name: "revived",
      private: false,
      archived: true,
      fork: false,
      owner: { login: "masseater" },
    },
    {
      id: RESTING_ID,
      name: "resting",
      private: false,
      archived: true,
      fork: false,
      owner: { login: "masseater" },
    },
    {
      id: ACTIVE_ID,
      name: "active",
      private: false,
      archived: false,
      fork: false,
      owner: { login: "masseater" },
    },
  ],
};

/** @hime5 repositories.github-repositories.test.archived */
const Archived = Schema.fromJsonString(Schema.Struct({ archived: Schema.Boolean }));

const archivedOf = ({ body }: Call): Option.Option<typeof Archived.Type> =>
  Schema.decodeOption(Archived)(body);

const unarchiveCalls = (ids: ReadonlySet<number>): Effect.Effect<readonly Call[]> =>
  Effect.gen(function* revive() {
    const calls = yield* Ref.make<readonly Call[]>([]);
    const context = yield* Effect.context();
    const record = (request: StrictRequest<DefaultBodyType>): Promise<Response> => {
      const route = `${request.method} ${new URL(request.url).pathname}`;
      const answered = Response.json({});
      return Effect.runPromiseWith(context)(
        Effect.promise(() => request.text()).pipe(
          Effect.flatMap((body) => Ref.update(calls, Arr.append({ route, body }))),
          Effect.as(answered),
        ),
      );
    };
    network.use(
      http.get(`${API}/installation/repositories`, () => Response.json(LISTED)),
      http.patch(`${API}/repos/*`, ({ request }) => record(request)),
    );
    yield* unarchive(ids);
    return yield* Ref.get(calls);
  });

test("unarchives only the archived repositories whose ids it is given", () =>
  Effect.runPromise(
    Effect.gen(function* revived() {
      const calls = yield* unarchiveCalls(new Set([REVIVED_ID, ACTIVE_ID]));

      expect(routesOf(calls)).toStrictEqual(["PATCH /repos/masseater/revived"]);
      expect(pipe(calls, Arr.map(archivedOf))).toStrictEqual([Option.some({ archived: false })]);
    }),
  ));
