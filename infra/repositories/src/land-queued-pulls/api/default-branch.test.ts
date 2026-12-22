import { Effect, Exit, Option } from "effect";
import { http } from "msw/http";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, test } from "vite-plus/test";

import { redVerify, requiredChecks } from "./default-branch.ts";
import { clientOf } from "./scope.ts";

/** @hime5 repositories.default-branch.test.workflow */
const WORKFLOW = "https://api.github.com/repos/masseater/site/actions/workflows/verify.yml";

/** @hime5 repositories.default-branch.test.runs */
const RUNS = `${WORKFLOW}/runs`;

/** @hime5 repositories.default-branch.test.jobs */
const JOBS = "https://api.github.com/repos/masseater/site/actions/runs/1/jobs";

/** @hime5 repositories.default-branch.test.job-page */
const JOB_PAGE = "https://github.com/masseater/site/actions/runs/1/job/2";

/** @hime5 repositories.default-branch.test.rules */
const RULES = "https://api.github.com/repos/masseater/site/rules/branches/main";

/** @hime5 repositories.default-branch.test.not-found */
const NOT_FOUND = 404;

/** @hime5 repositories.default-branch.test.plan-required */
const PLAN_REQUIRED = 403;

/** @hime5 repositories.default-branch.test.broken */
const BROKEN = 500;

/** @hime5 repositories.default-branch.test.network */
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

/** @hime5 repositories.default-branch.test.scope */
const scope = { client: clientOf("obviously-fake-token"), repo: "site", defaultBranch: "main" };

const lastVerifyFailed = (state: string): void => {
  network.use(
    http.get(WORKFLOW, () => Response.json({ state })),
    http.get(RUNS, () => Response.json({ workflow_runs: [{ id: 1 }] })),
    http.get(JOBS, () =>
      Response.json({
        jobs: [{ name: "verify", status: "completed", conclusion: "failure", html_url: JOB_PAGE }],
      }),
    ),
  );
};

test("a repository without a verify workflow has no red main", () =>
  Effect.runPromise(
    Effect.gen(function* noVerify() {
      network.use(
        http.get(WORKFLOW, () => Response.json({ message: "Not Found" }, { status: NOT_FOUND })),
      );
      const red = yield* redVerify(scope);

      expect(red).toStrictEqual(Option.none());
    }),
  ));

test("a main whose latest verify failed is red", () =>
  Effect.runPromise(
    Effect.gen(function* failedVerify() {
      lastVerifyFailed("active");
      const red = yield* redVerify(scope);

      expect(red).toStrictEqual(Option.some(JOB_PAGE));
    }),
  ));

test("the runs that a removed verify workflow left behind do not keep main red", () =>
  Effect.runPromise(
    Effect.gen(function* removedVerify() {
      lastVerifyFailed("deleted");
      const red = yield* redVerify(scope);

      expect(red).toStrictEqual(Option.none());
    }),
  ));

test("a failing request for the verify runs still fails the landing", () =>
  Effect.runPromise(
    Effect.gen(function* brokenVerify() {
      network.use(
        http.get(WORKFLOW, () => Response.json({ state: "active" })),
        http.get(RUNS, () => Response.json({ message: "Server Error" }, { status: BROKEN })),
      );
      const exit = yield* Effect.exit(redVerify(scope));

      expect(Exit.isFailure(exit)).toBe(true);
    }),
  ));

test("a private repository on GitHub Free, whose branch rules need a paid plan, requires no checks", () =>
  Effect.runPromise(
    Effect.gen(function* freePrivate() {
      network.use(
        http.get(RULES, () =>
          Response.json(
            {
              message:
                "Upgrade to GitHub Pro or make this repository public to enable this feature.",
            },
            { status: PLAN_REQUIRED },
          ),
        ),
      );
      const required = yield* requiredChecks(scope);

      expect(required).toStrictEqual(new Set());
    }),
  ));

test("a failing request for the branch rules still fails the landing", () =>
  Effect.runPromise(
    Effect.gen(function* brokenRules() {
      network.use(
        http.get(RULES, () => Response.json({ message: "Server Error" }, { status: BROKEN })),
      );
      const exit = yield* Effect.exit(requiredChecks(scope));

      expect(Exit.isFailure(exit)).toBe(true);
    }),
  ));
