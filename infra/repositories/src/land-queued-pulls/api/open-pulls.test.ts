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

/** @hime5 repositories.open-pulls.test.job */
type Job = Readonly<{ name: string; status: string; conclusion?: string }>;

const statesWith = (
  jobs: readonly Job[],
): Effect.Effect<readonly string[], GitHubRequestFailed> => {
  network.use(
    http.get(`${API}/pulls`, () => Response.json([LISTED])),
    http.get(`${API}/pulls/1`, () => Response.json({ mergeable_state: "unstable" })),
    http.get(`${API}/pulls/1/commits`, () => Response.json([{ sha: "head-1" }])),
    http.get(`${API}/actions/runs`, () =>
      Response.json({ total_count: 1, workflow_runs: [{ id: 1 }] }),
    ),
    http.get(`${API}/actions/runs/1/jobs`, () => Response.json({ total_count: jobs.length, jobs })),
  );
  const stateOf = Arr.map(({ state }: PullRequest) => state);
  return listOpenPulls({ scope, required: new Set([CHECK]) }).pipe(Effect.map(stateOf));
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
