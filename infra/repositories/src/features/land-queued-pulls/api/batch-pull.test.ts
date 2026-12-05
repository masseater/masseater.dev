import { Octokit } from "@octokit/rest";
import { Array as Arr, Effect, Option, Ref } from "effect";
import { http } from "msw/http";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, test } from "vite-plus/test";

import { pull } from "#/features/land-queued-pulls/model/pull-request.test.support.ts";

import { openBatch } from "./batch-pull.ts";

const API = "https://api.github.com";
const REPOSITORY = "/repos/masseater/site";
const BATCH_REF = `${REPOSITORY}/git/refs/heads/queue/batch`;
const UNPROCESSABLE = 422;
const BROKEN = 500;
const FIRST = 1;
const SECOND = 2;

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
