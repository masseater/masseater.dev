import { Effect, Option } from "effect";
import { http } from "msw/http";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, test } from "vite-plus/test";

import { memoryStore } from "#/shared/lib/app-store.test.support.ts";

import { landRepository } from "./land-repository.ts";

const API = "https://api.github.com";
const TOKEN = "obviously-fake-token";
const FAR_FUTURE = Date.parse("2999-01-01T00:00:00Z");
const HOLDER = 7;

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

test("a landing that finds the repository already being landed sends nothing to GitHub", () =>
  Effect.runPromise(
    Effect.gen(function* leased() {
      const requests: string[] = [];
      network.use(
        http.all(`${API}/*`, ({ request }) => {
          requests.push(request.url);
          return Response.json({});
        }),
      );
      const { env } = memoryStore({
        "queue_lease:1": `{"until":${String(FAR_FUTURE)},"holder":${String(HOLDER)}}`,
      });
      const outcome = yield* landRepository({
        token: TOKEN,
        env,
        target: { id: "1", repo: "site", defaultBranch: "main" },
      });

      expect(outcome).toStrictEqual({ landed: [], waitUntil: Option.none() });
      expect(requests).toStrictEqual([]);
    }),
  ));
