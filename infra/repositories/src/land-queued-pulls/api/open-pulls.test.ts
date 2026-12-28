import { Array as Arr, Effect } from "effect";
import { http } from "msw/http";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, test } from "vite-plus/test";

import type { GitHubRequestFailed, PullRequest } from "#/land-queued-pulls/model/index.ts";

import { listOpenPulls } from "./open-pulls.ts";
import { clientOf } from "./scope.ts";

/** @hime5 repositories.open-pulls.test.api */
const API = "https://api.github.com/repos/masseater/site";

/** @hime5 repositories.open-pulls.test.check */
const CHECK = "verify-renovate / verify-renovate";

/** @hime5 repositories.open-pulls.test.listed */
const LISTED = {
  number: 1,
  title: "chore(deps): update tools",
  draft: false,
  head: { ref: "renovate/tools", sha: "head-1" },
  base: { ref: "main" },
  created_at: "2026-12-24T02:25:00Z",
  user: { type: "Bot" },
  node_id: "node-1",
};

/** @hime5 repositories.open-pulls.test.scope */
const scope = { client: clientOf("obviously-fake-token"), repo: "site", defaultBranch: "main" };

/** @hime5 repositories.open-pulls.test.network */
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

/** @hime5 repositories.open-pulls.test.each-once */
const EACH_ONCE = 3;

/** @hime5 repositories.open-pulls.test.job */
type Job = Readonly<{ name: string; status: string; conclusion?: string }>;

const statesOf = Arr.map(({ state }: PullRequest) => state);

const statesWith = (
  jobs: readonly Job[],
): Effect.Effect<readonly string[], GitHubRequestFailed> => {
  network.use(
    http.get(`${API}/pulls`, () => Response.json([LISTED])),
    http.get(`${API}/pulls/1`, () => Response.json({ mergeable_state: "unstable" })),
    http.get(`${API}/pulls/1/commits`, () => Response.json([{ sha: "head-1" }])),
    http.get(`${API}/commits/head-1/check-runs`, () =>
      Response.json({ total_count: jobs.length, check_runs: jobs }),
    ),
  );
  return listOpenPulls({ scope, required: new Set([CHECK]) }).pipe(Effect.map(statesOf));
};

test("a pull request that GitHub would merge is blocked until its required check passes", () =>
  Effect.runPromise(
    Effect.gen(function* unmet() {
      const missing = yield* statesWith([]);
      const running = yield* statesWith([{ name: CHECK, status: "in_progress" }]);
      const failed = yield* statesWith([
        { name: CHECK, status: "completed", conclusion: "failure" },
      ]);

      expect([missing, running, failed]).toStrictEqual([["BLOCKED"], ["BLOCKED"], ["BLOCKED"]]);
    }),
  ));

test("a pull request whose required check passed or was skipped keeps the state from GitHub", () =>
  Effect.runPromise(
    Effect.gen(function* met() {
      const passed = yield* statesWith([
        { name: CHECK, status: "completed", conclusion: "success" },
      ]);
      const skipped = yield* statesWith([
        { name: CHECK, status: "completed", conclusion: "skipped" },
      ]);

      expect([passed, skipped]).toStrictEqual([["UNSTABLE"], ["UNSTABLE"]]);
    }),
  ));

test("a pull request costs one request for its state, one for its commits and one for its checks, and a draft costs none", () =>
  Effect.runPromise(
    Effect.gen(function* frugal() {
      const requests: string[] = [];
      const answer =
        (body: object) =>
        ({ request }: Readonly<{ request: Readonly<{ url: string }> }>): Response => {
          requests.push(new URL(request.url).pathname);
          return Response.json(body);
        };
      network.use(
        http.get(`${API}/pulls`, () =>
          Response.json([LISTED, { ...LISTED, number: 2, draft: true }]),
        ),
        http.get(`${API}/pulls/1`, answer({ mergeable_state: "clean" })),
        http.get(`${API}/pulls/1/commits`, answer([{ sha: "head-1" }])),
        http.get(
          `${API}/commits/head-1/check-runs`,
          answer({
            total_count: 1,
            check_runs: [{ name: CHECK, status: "completed", conclusion: "success" }],
          }),
        ),
      );
      const pulls = yield* listOpenPulls({ scope, required: new Set([CHECK]) });

      expect(statesOf(pulls)).toStrictEqual(["CLEAN", "DRAFT"]);
      expect(new Set(requests)).toStrictEqual(
        new Set([
          "/repos/masseater/site/commits/head-1/check-runs",
          "/repos/masseater/site/pulls/1",
          "/repos/masseater/site/pulls/1/commits",
        ]),
      );
      expect(requests).toHaveLength(EACH_ONCE);
    }),
  ));
