import { Effect } from "effect";
import { http } from "msw/http";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, test } from "vite-plus/test";

import { memoryStore } from "#/shared/lib/app-store.test.support.ts";

import { sweepQueues } from "./queue-sweep.ts";

const API = "https://api.github.com";
const REPOSITORY = "/repos/masseater/site";
const NOT_FOUND = 404;
const BROKEN = 500;
const TOKEN = "obviously-fake-token";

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

test("a private repository is skipped, because GitHub Free gives it no rulesets to gate a landing", () =>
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
        http.get(`${API}/repos/masseater/notes/contents/*`, () => Response.json({})),
      );
      const swept = yield* sweepQueues({ token: TOKEN, env: memoryStore().env });
      expect(swept).toStrictEqual([]);
    }),
  ));
