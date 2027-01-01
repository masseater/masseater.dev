import { Effect, Logger, Option, References, String as Str } from "effect";
import { http } from "msw/http";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, test, vi } from "vite-plus/test";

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

/** @hime5 repositories.queue-sweep.test.errors */
const errors = vi.hoisted(() => vi.spyOn(console, "error"));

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
      open_issues_count: 1,
    },
  ],
});

test("a repository with open pull requests but no queue workflow is skipped and the sweep goes on", ({
  appStore,
}) =>
  Effect.runPromise(
    Effect.gen(function* noQueue() {
      network.use(
        http.get(`${API}/installation/repositories`, () => installation.clone()),
        http.get(`${API}${REPOSITORY}/contents/*`, () =>
          Response.json({ message: "Not Found" }, { status: NOT_FOUND }),
        ),
      );
      const swept = yield* sweepQueues({ token: TOKEN, env: appStore().env });

      expect(swept).toStrictEqual([]);
      expect(errors).not.toHaveBeenCalled();
    }),
  ));

test.for(["pr-title.yml", "update-branches.yml"])(
  "a public repository that has %s is swept",
  (workflow, { appStore }) =>
    Effect.runPromise(
      Effect.gen(function* joined() {
        network.use(
          http.get(`${API}/installation/repositories`, () => installation.clone()),
          http.get(`${API}${REPOSITORY}/contents/*`, ({ request }) => {
            if (Str.endsWith(workflow)(request.url)) {
              return Response.json({ name: workflow });
            }
            return Response.json({ message: "Not Found" }, { status: NOT_FOUND });
          }),
        );
        const { env } = appStore({
          "queue_lease:1": `{"until":${String(FAR_FUTURE)},"holder":${String(HOLDER)}}`,
        });
        const swept = yield* sweepQueues({ token: TOKEN, env });

        expect(swept).toStrictEqual([
          { repositoryId: "1", outcome: { landed: [], waitUntil: Option.none() } },
        ]);
      }),
    ),
);

test("a repository whose queue workflow GitHub fails to look up is named in a warning, and the sweep goes on", ({
  appStore,
}) =>
  Effect.runPromise(
    Effect.gen(function* unanswered() {
      network.use(
        http.get(`${API}/installation/repositories`, () => installation.clone()),
        http.get(`${API}${REPOSITORY}/contents/*`, () =>
          Response.json({ message: "Server Error" }, { status: BROKEN }),
        ),
      );
      const logged: unknown[] = [];
      const recorded = Logger.make(({ logLevel, message, fiber }) => {
        logged.push([logLevel, message, fiber.getRef(References.CurrentLogAnnotations)]);
      });
      const swept = yield* sweepQueues({ token: TOKEN, env: appStore().env }).pipe(
        Effect.provideService(References.CurrentLoggers, new Set([recorded])),
      );

      expect(swept).toStrictEqual([]);
      expect(logged).toStrictEqual([["Warn", ["queue.lookup_failed"], { repo: "site" }]]);
    }),
  ));

test("a sweep that cannot list the installation's repositories lands nothing instead of failing", ({
  appStore,
}) =>
  Effect.runPromise(
    Effect.gen(function* unlisted() {
      network.use(
        http.get(`${API}/installation/repositories`, () =>
          Response.json({ message: "Server Error" }, { status: BROKEN }),
        ),
      );
      const swept = yield* sweepQueues({ token: TOKEN, env: appStore().env });

      expect(swept).toStrictEqual([]);
    }),
  ));

test("a private repository is swept without a queue workflow, because it may have no CI at all", ({
  appStore,
}) =>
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
                open_issues_count: 1,
              },
            ],
          }),
        ),
        http.get(`${API}/repos/masseater/notes/contents/*`, () =>
          Response.json({ message: "Not Found" }, { status: NOT_FOUND }),
        ),
      );
      const { env } = appStore({
        "queue_lease:2": `{"until":${String(FAR_FUTURE)},"holder":${String(HOLDER)}}`,
      });
      const swept = yield* sweepQueues({ token: TOKEN, env });

      expect(swept).toStrictEqual([
        { repositoryId: "2", outcome: { landed: [], waitUntil: Option.none() } },
      ]);
    }),
  ));

test("a repository with nothing open costs the sweep no request of its own", ({ appStore }) =>
  Effect.runPromise(
    Effect.gen(function* nothingOpen() {
      const requests: string[] = [];
      network.use(
        http.all(`${API}/repos/*`, ({ request }) => {
          requests.push(request.url);
          return Response.json([]);
        }),
        http.get(`${API}/installation/repositories`, () =>
          Response.json({
            total_count: 1,
            repositories: [
              {
                id: 3,
                name: "quiet",
                owner: { login: "masseater" },
                archived: false,
                fork: false,
                private: false,
                default_branch: "main",
                open_issues_count: 0,
              },
            ],
          }),
        ),
      );
      const swept = yield* sweepQueues({ token: TOKEN, env: appStore().env });

      expect(swept).toStrictEqual([]);
      expect(requests).toStrictEqual([]);
    }),
  ));
