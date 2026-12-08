import { Effect, Option } from "effect";
import { http } from "msw/http";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, test } from "vite-plus/test";

import { memoryStore } from "#/api/index.test.support.ts";

import { sweepQueues } from "./queue-sweep.ts";

/** @hime5 repositories.queue-sweep.test.api */
const API = "https://api.github.com";

/** @hime5 repositories.queue-sweep.test.repository */
const REPOSITORY = "/repos/masseater/site";

/** @hime5 repositories.queue-sweep.test.not-found */
const NOT_FOUND = 404;

/** @hime5 repositories.queue-sweep.test.broken */
const BROKEN = 500;

/** @hime5 repositories.queue-sweep.test.token */
const TOKEN = "obviously-fake-token";

/** @hime5 repositories.queue-sweep.test.far-future */
const FAR_FUTURE = Date.parse("2999-01-01T00:00:00Z");

/** @hime5 repositories.queue-sweep.test.holder */
const HOLDER = 7;

/** @hime5 repositories.queue-sweep.test.network */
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

/** @hime5 repositories.queue-sweep.test.installation */
const installation = Response.json({
  total_count: 1,
  repositories: [
    {
      id: 1,
      name: "site",
      owner: { login: "masseater" },
      archived: false,
      fork: false,
      private: false,
      default_branch: "main",
    },
  ],
});

test("a repository with open pull requests but no queue workflow is skipped and the sweep goes on", () =>
  Effect.runPromise(
    Effect.gen(function* noQueue() {
      network.use(
        http.get(`${API}/installation/repositories`, () => installation.clone()),
        http.get(`${API}${REPOSITORY}/pulls`, () => Response.json([{ number: 1 }])),
        http.get(`${API}${REPOSITORY}/contents/*`, () =>
          Response.json({ message: "Not Found" }, { status: NOT_FOUND }),
        ),
      );
      const swept = yield* sweepQueues({ token: TOKEN, env: memoryStore().env });

      expect(swept).toStrictEqual([]);
    }),
  ));

test("a sweep that cannot list the installation's repositories lands nothing instead of failing", () =>
  Effect.runPromise(
    Effect.gen(function* unlisted() {
      network.use(
        http.get(`${API}/installation/repositories`, () =>
          Response.json({ message: "Server Error" }, { status: BROKEN }),
        ),
      );
      const swept = yield* sweepQueues({ token: TOKEN, env: memoryStore().env });

      expect(swept).toStrictEqual([]);
    }),
  ));

test("a private repository is swept without a queue workflow, because it may have no CI at all", () =>
  Effect.runPromise(
    Effect.gen(function* privateRepository() {
      network.use(
        http.get(`${API}/installation/repositories`, () =>
          Response.json({
            total_count: 1,
            repositories: [
              {
                id: 2,
                name: "notes",
                owner: { login: "masseater" },
                archived: false,
                fork: false,
                private: true,
                default_branch: "main",
              },
            ],
          }),
        ),
        http.get(`${API}/repos/masseater/notes/pulls`, () => Response.json([{ number: 1 }])),
        http.get(`${API}/repos/masseater/notes/contents/*`, () =>
          Response.json({ message: "Not Found" }, { status: NOT_FOUND }),
        ),
      );
      const { env } = memoryStore({
        "queue_lease:2": `{"until":${String(FAR_FUTURE)},"holder":${String(HOLDER)}}`,
      });
      const swept = yield* sweepQueues({ token: TOKEN, env });

      expect(swept).toStrictEqual([
        { repositoryId: "2", outcome: { landed: [], waitUntil: Option.none() } },
      ]);
    }),
  ));
