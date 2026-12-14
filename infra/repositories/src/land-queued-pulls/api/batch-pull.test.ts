import { Octokit } from "@octokit/rest";
import { Array as Arr, Effect, Option, Ref } from "effect";
import { http } from "msw/http";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, test } from "vite-plus/test";

import type { PullRequest } from "#/land-queued-pulls/model/index.ts";

import { openBatch } from "./batch-pull.ts";

/** @hime5 repositories.land-queued-pulls.api.batch-pull.test.main */
const MAIN = "main";

const pull = (number: number): PullRequest => ({
  number,
  title: `change ${String(number)}`,
  draft: false,
  branch: `branch-${String(number)}`,
  head: `head-${String(number)}`,
  base: MAIN,
  createdAt: `2026-11-27T00:00:0${String(number)}Z`,
  state: "CLEAN",
  bot: false,
  autoMerge: false,
  nodeId: `node-${String(number)}`,
  commits: [`head-${String(number)}`],
  checks: [],
});

/** @hime5 repositories.land-queued-pulls.batch-pull.test.api */
const API = "https://api.github.com";

/** @hime5 repositories.land-queued-pulls.batch-pull.test.repository */
const REPOSITORY = "/repos/masseater/site";

/** @hime5 repositories.land-queued-pulls.batch-pull.test.batch-ref */
const BATCH_REF = `${REPOSITORY}/git/refs/heads/queue/batch`;

/** @hime5 repositories.land-queued-pulls.batch-pull.test.unprocessable */
const UNPROCESSABLE = 422;

/** @hime5 repositories.land-queued-pulls.batch-pull.test.broken */
const BROKEN = 500;

/** @hime5 repositories.land-queued-pulls.batch-pull.test.first */
const FIRST = 1;

/** @hime5 repositories.land-queued-pulls.batch-pull.test.second */
const SECOND = 2;

/** @hime5 repositories.land-queued-pulls.batch-pull.test.network */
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

/** @hime5 repositories.land-queued-pulls.batch-pull.test.scope */
const scope = {
  client: new Octokit({ auth: "obviously-fake-token" }),
  repo: "site",
  defaultBranch: "main",
};

test("a batch that cannot start lands nothing and leaves the pull requests to be merged one by one", () =>
  Effect.runPromise(
    Effect.gen(function* missingBranch() {
      const routes = yield* Ref.make<readonly string[]>([]);
      const context = yield* Effect.context();
      const recorded = (route: string, response: Response): Promise<Response> =>
        routes.pipe(
          Ref.update(Arr.append(route)),
          Effect.as(response),
          Effect.runPromiseWith(context),
        );
      network.use(
        http.delete(`${API}${BATCH_REF}`, () =>
          recorded(
            "DELETE batch",
            Response.json({ message: "Reference does not exist" }, { status: UNPROCESSABLE }),
          ),
        ),
        http.get(`${API}${REPOSITORY}/branches/main`, () =>
          recorded("GET main", Response.json({ message: "Server Error" }, { status: BROKEN })),
        ),
      );
      const opened = yield* openBatch({ scope, pulls: [pull(FIRST), pull(SECOND)] });

      expect(opened).toStrictEqual(Option.none());

      const called = yield* Ref.get(routes);

      expect(called).toStrictEqual(["DELETE batch", "GET main", "DELETE batch"]);
    }),
  ));
