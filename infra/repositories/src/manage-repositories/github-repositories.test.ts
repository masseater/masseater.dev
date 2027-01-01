import { Array as Arr, Effect, Option, Ref, Schema, String as Str, pipe } from "effect";
import type { DefaultBodyType, StrictRequest } from "msw";
import { http } from "msw/http";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, test, vi } from "vite-plus/test";

import { hide, unarchive, updateRepository } from "./github-repositories.ts";
import type { RepositoryLabel, RepositorySettingsProps } from "./github-repositories.ts";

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

/** @hime5 repositories.github-repositories.test.not-found */
const NOT_FOUND = 404;

const respond = ({
  route,
  url,
  missing,
}: Readonly<{ route: string; url: string; missing: readonly string[] }>): Response => {
  if (missing.includes(route)) {
    return Response.json({ message: "Not Found" }, { status: NOT_FOUND });
  }
  return answer(url);
};

const callsFor = (
  settings: RepositorySettingsProps,
  missing: readonly string[] = [],
): Effect.Effect<readonly Call[]> =>
  Effect.gen(function* apply() {
    const calls = yield* Ref.make<readonly Call[]>([]);
    const context = yield* Effect.context();
    const record = (request: StrictRequest<DefaultBodyType>): Promise<Response> => {
      const route = `${request.method} ${new URL(request.url).pathname}`;
      const answered = respond({ route, url: request.url, missing });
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

test("squash merges take the pull request title that the pr-title check validated", () =>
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

/** @hime5 repositories.github-repositories.test.served */
const SERVED: RepositorySettingsProps = { ...PRIVATE, pages: true };

/** @hime5 repositories.github-repositories.test.pages-route */
const PAGES_ROUTE = `${REPOSITORY}/pages`;

/** @hime5 repositories.github-repositories.test.published-route */
const PUBLISHED_ROUTE = `${REPOSITORY}/branches/gh-pages`;

/** @hime5 repositories.github-repositories.test.pages-site */
const PagesSite = Schema.fromJsonString(
  Schema.Struct({ source: Schema.Struct({ branch: Schema.String, path: Schema.String }) }),
);

const pagesRoutesOf = (calls: readonly Call[]): readonly string[] =>
  pipe(
    routesOf(calls),
    Arr.filter((route) => Str.endsWith(PAGES_ROUTE)(route) || Str.endsWith(PUBLISHED_ROUTE)(route)),
  );

test("turns GitHub Pages on from the gh-pages branch when it is off", () =>
  Effect.runPromise(
    Effect.gen(function* served() {
      const calls = yield* callsFor(SERVED, [`GET ${PAGES_ROUTE}`]);

      expect(pagesRoutesOf(calls)).toStrictEqual([
        `GET ${PAGES_ROUTE}`,
        `GET ${PUBLISHED_ROUTE}`,
        `POST ${PAGES_ROUTE}`,
      ]);
      expect(
        pipe(
          calls,
          Arr.findFirst(({ route }) => route === `POST ${PAGES_ROUTE}`),
          Option.flatMap(({ body }) => Schema.decodeOption(PagesSite)(body)),
        ),
      ).toStrictEqual(Option.some({ source: { branch: "gh-pages", path: "/" } }));
    }),
  ));

test("leaves GitHub Pages as it is when it is already on", () =>
  Effect.runPromise(
    Effect.gen(function* kept() {
      const calls = yield* callsFor(SERVED);

      expect(pagesRoutesOf(calls)).toStrictEqual([`GET ${PAGES_ROUTE}`]);
    }),
  ));

test("waits for the first publish before turning GitHub Pages on", () =>
  Effect.runPromise(
    Effect.gen(function* unpublished() {
      const calls = yield* callsFor(SERVED, [`GET ${PAGES_ROUTE}`, `GET ${PUBLISHED_ROUTE}`]);

      expect(pagesRoutesOf(calls)).toStrictEqual([`GET ${PAGES_ROUTE}`, `GET ${PUBLISHED_ROUTE}`]);
    }),
  ));

/** @hime5 repositories.github-repositories.test.revived-id */
const REVIVED_ID = 1;

/** @hime5 repositories.github-repositories.test.resting-id */
const RESTING_ID = 2;

/** @hime5 repositories.github-repositories.test.active-id */
const ACTIVE_ID = 3;

/** @hime5 repositories.github-repositories.test.hidden-id */
const HIDDEN_ID = 4;

/** @hime5 repositories.github-repositories.test.listed */
const LISTED = {
  total_count: HIDDEN_ID,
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
    {
      id: HIDDEN_ID,
      name: "hidden",
      private: true,
      archived: true,
      fork: false,
      owner: { login: "masseater" },
    },
  ],
};

/** @hime5 repositories.github-repositories.test.archived */
const Archived = Schema.fromJsonString(Schema.Struct({ archived: Schema.Boolean }));

const archivedOf = ({ body }: Call): Option.Option<typeof Archived.Type> =>
  Schema.decodeOption(Archived)(body);

const patchesBy = (act: Effect.Effect<void>): Effect.Effect<readonly Call[]> =>
  Effect.gen(function* patches() {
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
    yield* act;
    return yield* Ref.get(calls);
  });

test("unarchives only the archived repositories whose ids it is given", () =>
  Effect.runPromise(
    Effect.gen(function* revived() {
      const calls = yield* patchesBy(unarchive(new Set([REVIVED_ID, ACTIVE_ID])));

      expect(routesOf(calls)).toStrictEqual(["PATCH /repos/masseater/revived"]);
      expect(pipe(calls, Arr.map(archivedOf))).toStrictEqual([Option.some({ archived: false })]);
    }),
  ));

/** @hime5 repositories.github-repositories.test.hidden-patch */
const HiddenPatch = Schema.fromJsonString(
  Schema.Struct({
    archived: Schema.optionalKey(Schema.Boolean),
    private: Schema.optionalKey(Schema.Boolean),
  }),
);

test("makes a given public repository private and archives it again", () =>
  Effect.runPromise(
    Effect.gen(function* hidden() {
      const calls = yield* patchesBy(hide(new Set([REVIVED_ID, HIDDEN_ID])));

      expect(routesOf(calls)).toStrictEqual([
        "PATCH /repos/masseater/revived",
        "PATCH /repos/masseater/revived",
        "PATCH /repos/masseater/revived",
      ]);
      expect(
        pipe(
          calls,
          Arr.map(({ body }) => Schema.decodeOption(HiddenPatch)(body)),
        ),
      ).toStrictEqual([
        Option.some({ archived: false }),
        Option.some({ private: true }),
        Option.some({ archived: true }),
      ]);
    }),
  ));

/** @hime5 repositories.github-repositories.test.label-page-size */
const LABEL_PAGE_SIZE = 100;

/** @hime5 repositories.github-repositories.test.second-page */
const SECOND_PAGE = "2";

/** @hime5 repositories.github-repositories.test.declared-labels */
const DECLARED_LABELS: readonly RepositoryLabel[] = [
  { name: "project", color: "7381f7", description: "新規アプリ" },
  { name: "bug", color: "d73a4a", description: "欠陥を正す" },
  { name: "feature", color: "0075ca", description: "機能を足す" },
  { name: "improve", color: "0e8a16", description: "品質を上げる" },
  { name: "refactor", color: "6e7781", description: "内部を整える" },
];

/** @hime5 repositories.github-repositories.test.label-payload */
const LabelPayload = Schema.fromJsonString(
  Schema.Struct({
    name: Schema.optionalKey(Schema.String),
    new_name: Schema.optionalKey(Schema.String),
    color: Schema.optionalKey(Schema.String),
    description: Schema.optionalKey(Schema.String),
  }),
);

/** @hime5 repositories.github-repositories.test.existing-label-input */
type ExistingLabelInput = Readonly<{
  id: number;
  name: string;
  color: string;
  description?: string;
}>;

/** @hime5 repositories.github-repositories.test.existing-label */
type ExistingLabel = Readonly<{
  id: number;
  node_id: string;
  url: string;
  name: string;
  color: string;
  description: string | null;
  default: boolean;
  archived_at: null;
  archived_by: null;
}>;

const absent = (): null => Option.getOrNull(Option.none());

const emptyResponse = (): Response => new Response(absent(), { status: NO_CONTENT });

const existingLabel = ({ id, name, color, description }: ExistingLabelInput): ExistingLabel => ({
  id,
  node_id: `LA_${String(id)}`,
  url: `${API}${REPOSITORY}/labels/${encodeURIComponent(name)}`,
  name,
  color,
  description: Option.getOrNull(Option.fromNullishOr(description)),
  default: false,
  archived_at: absent(),
  archived_by: absent(),
});

/** @hime5 repositories.github-repositories.test.created-label */
const CREATED_LABEL: ExistingLabel = existingLabel({
  id: ACTIVE_ID,
  name: "created",
  color: "000000",
  description: "",
});

/** @hime5 repositories.github-repositories.test.updated-label */
const UPDATED_LABEL: ExistingLabel = existingLabel({
  id: ACTIVE_ID,
  name: "updated",
  color: "000000",
  description: "",
});

const labelCallsFor = (
  pages: Readonly<Record<string, readonly ExistingLabel[]>>,
  labels: readonly RepositoryLabel[],
): Effect.Effect<readonly Call[]> =>
  Effect.gen(function* sync() {
    const calls = yield* Ref.make<readonly Call[]>([]);
    const context = yield* Effect.context();
    const record = (
      request: StrictRequest<DefaultBodyType>,
      response: Response,
    ): Promise<Response> =>
      Effect.runPromiseWith(context)(
        Effect.promise(() => request.text()).pipe(
          Effect.flatMap((body) =>
            Ref.update(
              calls,
              Arr.append({ route: `${request.method} ${new URL(request.url).pathname}`, body }),
            ),
          ),
          Effect.as(response),
        ),
      );
    network.use(
      http.get(`${API}${REPOSITORY}/labels`, ({ request }) => {
        const page = new URL(request.url).searchParams.get("page") ?? "1";
        return record(request, Response.json(pages[page] ?? []));
      }),
      http.post(`${API}${REPOSITORY}/labels`, ({ request }) =>
        record(request, Response.json(CREATED_LABEL)),
      ),
      http.patch(`${API}${REPOSITORY}/labels/*`, ({ request }) =>
        record(request, Response.json(UPDATED_LABEL)),
      ),
      http.delete(`${API}${REPOSITORY}/labels/*`, ({ request }) =>
        record(request, emptyResponse()),
      ),
      http.all(`${API}/*`, ({ request }) => Promise.resolve(answer(request.url))),
    );
    yield* updateRepository({ ...PUBLIC, issues: true, labels });
    return yield* Ref.get(calls);
  });

const payloadsFor = (
  calls: readonly Call[],
  route: string,
): readonly (typeof LabelPayload.Type)[] =>
  pipe(
    calls,
    Arr.filter((call) => call.route === route),
    Arr.flatMap(({ body }) => Option.toArray(Schema.decodeOption(LabelPayload)(body))),
  );

/** @hime5 repositories.github-repositories.test.mixed-labels */
const MIXED_LABELS: readonly ExistingLabel[] = [
  existingLabel({
    id: REVIVED_ID,
    name: "project",
    color: "7381F7",
    description: "新規アプリ",
  }),
  existingLabel({
    id: RESTING_ID,
    name: "bug",
    color: "d73a4a",
    description: "Something isn't working",
  }),
  existingLabel({ id: ACTIVE_ID, name: "Feature", color: "a2eeef" }),
  existingLabel({ id: REVIVED_ID + ACTIVE_ID, name: "projects", color: "7381f7" }),
  existingLabel({
    id: RESTING_ID + ACTIVE_ID,
    name: "deploy-failure",
    color: "B60205",
    description: "main のデプロイが失敗した",
  }),
  existingLabel({ id: ACTIVE_ID + ACTIVE_ID, name: "autorelease: pending", color: "ededed" }),
  existingLabel({
    id: ACTIVE_ID + ACTIVE_ID + REVIVED_ID,
    name: "good first issue",
    color: "7057ff",
    description: "Good",
  }),
];

test("syncs declared labels, skips matching ones, and deletes undeclared labels including spaces and colons", () =>
  Effect.runPromise(
    Effect.gen(function* synced() {
      const calls = yield* labelCallsFor({ "1": MIXED_LABELS }, DECLARED_LABELS);

      expect(routesOf(calls)).toStrictEqual([
        `GET ${REPOSITORY}/labels`,
        `PATCH ${REPOSITORY}/labels/bug`,
        `PATCH ${REPOSITORY}/labels/Feature`,
        `POST ${REPOSITORY}/labels`,
        `POST ${REPOSITORY}/labels`,
        `DELETE ${REPOSITORY}/labels/projects`,
        `DELETE ${REPOSITORY}/labels/deploy-failure`,
        `DELETE ${REPOSITORY}/labels/autorelease%3A%20pending`,
        `DELETE ${REPOSITORY}/labels/good%20first%20issue`,
      ]);
      expect(payloadsFor(calls, `PATCH ${REPOSITORY}/labels/bug`)).toStrictEqual([
        { color: "d73a4a", description: "欠陥を正す" },
      ]);
      expect(payloadsFor(calls, `PATCH ${REPOSITORY}/labels/Feature`)).toStrictEqual([
        { new_name: "feature", color: "0075ca", description: "機能を足す" },
      ]);
      expect(payloadsFor(calls, `POST ${REPOSITORY}/labels`)).toStrictEqual([
        { name: "improve", color: "0e8a16", description: "品質を上げる" },
        { name: "refactor", color: "6e7781", description: "内部を整える" },
      ]);
    }),
  ));

test("makes no label mutation calls when repository labels already match the declaration", () =>
  Effect.runPromise(
    Effect.gen(function* alreadySynced() {
      const existing = pipe(
        DECLARED_LABELS,
        Arr.map((label, index) =>
          existingLabel({
            id: index + REVIVED_ID,
            name: label.name,
            color: label.color,
            description: label.description,
          }),
        ),
      );

      const calls = yield* labelCallsFor({ "1": existing }, DECLARED_LABELS);

      expect(routesOf(calls)).toStrictEqual([`GET ${REPOSITORY}/labels`]);
    }),
  ));

test("paginates repository labels past one page and deletes undeclared labels on later pages", () =>
  Effect.runPromise(
    Effect.gen(function* paginated() {
      const firstPage = Arr.makeBy(LABEL_PAGE_SIZE, (index) =>
        existingLabel({
          id: index + REVIVED_ID,
          name: `extra-${String(index)}`,
          color: "ededed",
        }),
      );
      const secondPage = [
        existingLabel({
          id: LABEL_PAGE_SIZE + REVIVED_ID,
          name: "project",
          color: "7381f7",
          description: "新規アプリ",
        }),
        existingLabel({
          id: LABEL_PAGE_SIZE + RESTING_ID,
          name: "stale-page-two",
          color: "ededed",
        }),
      ];

      const calls = yield* labelCallsFor(
        { "1": firstPage, [SECOND_PAGE]: secondPage },
        Arr.take(DECLARED_LABELS, REVIVED_ID),
      );

      expect(
        pipe(
          routesOf(calls),
          Arr.filter((route) => route === `GET ${REPOSITORY}/labels`),
        ),
      ).toHaveLength(RESTING_ID);
      expect(routesOf(calls)).toContain(`DELETE ${REPOSITORY}/labels/stale-page-two`);
      expect(routesOf(calls)).not.toContain(`DELETE ${REPOSITORY}/labels/project`);
    }),
  ));
