import { Effect, Exit, Option } from "effect";
import { http } from "msw/http";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, test } from "vite-plus/test";

import { redVerify, requiredChecks } from "./default-branch.ts";
import { clientOf } from "./scope.ts";

const RUNS = "https://api.github.com/repos/masseater/site/actions/workflows/verify.yml/runs";
const RULES = "https://api.github.com/repos/masseater/site/rules/branches/main";
const NOT_FOUND = 404;
const PLAN_REQUIRED = 403;
const BROKEN = 500;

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

const scope = { client: clientOf("obviously-fake-token"), repo: "site", defaultBranch: "main" };

test("a repository without a verify workflow has no red main", () =>
  Effect.runPromise(
    Effect.gen(function* noVerify() {
      network.use(
        http.get(RUNS, () => Response.json({ message: "Not Found" }, { status: NOT_FOUND })),
      );
      const red = yield* redVerify(scope);

      expect(red).toStrictEqual(Option.none());
    }),
  ));

test("a failing request for the verify runs still fails the landing", () =>
  Effect.runPromise(
    Effect.gen(function* brokenVerify() {
      network.use(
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
