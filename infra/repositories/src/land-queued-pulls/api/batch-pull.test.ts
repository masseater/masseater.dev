import { Octokit } from "@octokit/rest";
import { Array as Arr, Effect, Option, Ref, Schema, pipe } from "effect";
import { http } from "msw/http";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, test } from "vite-plus/test";

import { abandon, fastForward, openBatch } from "./batch-pull.ts";
import type { Batch, PullRequest } from "./queue/index.ts";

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
  updatedAt: `2026-11-27T00:00:0${String(number)}Z`,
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

/** @hime5 repositories.land-queued-pulls.batch-pull.test.first-pull */
const FIRST_PULL = 1;

/** @hime5 repositories.land-queued-pulls.batch-pull.test.second-pull */
const SECOND_PULL = 2;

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
      const opened = yield* openBatch({ scope, pulls: [pull(FIRST_PULL), pull(SECOND_PULL)] });

      expect(opened).toStrictEqual(Option.none());

      const called = yield* Ref.get(routes);

      expect(called).toStrictEqual(["DELETE batch", "GET main", "DELETE batch"]);
    }),
  ));

/** @hime5 repositories.land-queued-pulls.batch-pull.test.landing-batch */
const BATCH: Batch = {
  number: 99,
  tip: "squash-2",
  createdAt: Date.parse("2026-11-27T00:10:00Z"),
  members: pipe(
    [pull(FIRST_PULL), pull(SECOND_PULL)],
    Arr.map(({ number, branch, head }) => ({
      number,
      branch,
      head,
      squash: `squash-${String(number)}`,
    })),
  ),
  checks: [],
};

/** @hime5 repositories.land-queued-pulls.batch-pull.test.main-history */
const MAIN_HISTORY = ["base", "squash-1", "squash-2"];

/** @hime5 repositories.land-queued-pulls.batch-pull.test.proposed */
type Proposed = Readonly<{
  number: number;
  pushed: string;
  shown: string;
  state: "open" | "merged" | "closed";
}>;

/** @hime5 repositories.land-queued-pulls.batch-pull.test.hub */
type Hub = Readonly<{ main: string; pulls: readonly Proposed[] }>;

const proposed = (number: number): Proposed => ({
  number,
  pushed: `head-${String(number)}`,
  shown: `head-${String(number)}`,
  state: "open",
});

const isIn = (main: string, sha: string): boolean =>
  pipe(
    MAIN_HISTORY,
    Arr.takeWhile((commit) => commit !== main),
    Arr.append(main),
    Arr.contains(sha),
  );

const mainMoved = ({ pulls }: Hub, main: string): Hub => ({
  main,
  pulls: pipe(
    pulls,
    Arr.map((found): Proposed => {
      if (found.state === "open" && isIn(main, found.shown)) {
        return { ...found, state: "merged" };
      }
      return found;
    }),
  ),
});

const pushedOnto = (main: string, found: Proposed, sha: string): Proposed => {
  if (isIn(main, sha)) {
    return { ...found, pushed: sha, shown: sha, state: "closed" };
  }
  return { ...found, pushed: sha };
};

/** @hime5 repositories.land-queued-pulls.batch-pull.test.touched */
type Touched = Readonly<{ number: number; change: (found: Proposed) => Proposed }>;

const touch = ({ main, pulls }: Hub, { number, change }: Touched): Hub => ({
  main,
  pulls: pipe(
    pulls,
    Arr.map((found) => {
      if (found.number === number) {
        return change(found);
      }
      return found;
    }),
  ),
});

/** @hime5 repositories.land-queued-pulls.batch-pull.test.asked */
type Asked = Readonly<{ hub: Ref.Ref<Hub>; number: number }>;

const read = (
  { hub, number }: Asked,
  answer: (found: Proposed) => unknown,
): Effect.Effect<Response> =>
  Ref.get(hub).pipe(
    Effect.map(({ pulls }) =>
      pipe(
        pulls,
        Arr.findFirst((found) => found.number === number),
        Option.map(answer),
        Option.getOrNull,
      ),
    ),
    Effect.map((body) => Response.json(body)),
  );

const look = ({ hub, number }: Asked): Effect.Effect<Response> =>
  read({ hub, number }, ({ shown }) => ({ head: { sha: shown } })).pipe(
    Effect.tap(() =>
      Ref.update(hub, (current) =>
        touch(current, { number, change: (found) => ({ ...found, shown: found.pushed }) }),
      ),
    ),
  );

const decodePush = Schema.decodeUnknownEffect(Schema.Struct({ sha: Schema.String }));

const push = (
  hub: Ref.Ref<Hub>,
  { body, moved }: Readonly<{ body: Promise<unknown>; moved: (hub: Hub, sha: string) => Hub }>,
): Effect.Effect<Response> =>
  Effect.promise(() => body).pipe(
    Effect.flatMap(decodePush),
    Effect.flatMap(({ sha }) => Ref.update(hub, (current) => moved(current, sha))),
    Effect.as(Response.json({})),
    Effect.orDie,
  );

const pushHead = ({ hub, number }: Asked, body: Promise<unknown>): Effect.Effect<Response> =>
  push(hub, {
    body,
    moved: (current, sha) =>
      touch(current, { number, change: (found) => pushedOnto(current.main, found, sha) }),
  });

/** @hime5 repositories.land-queued-pulls.batch-pull.test.landing */
type Landing = Readonly<{ pulls: readonly Proposed[]; refusesMain?: boolean }>;

/** @hime5 repositories.land-queued-pulls.batch-pull.test.landed */
type Landed = Readonly<{ moved: boolean; pulls: readonly Proposed[] }>;

const serveHub = (
  hub: Ref.Ref<Hub>,
  respond: (response: Effect.Effect<Response>) => Promise<Response>,
): void => {
  network.use(
    http.delete(`${API}${BATCH_REF}`, () => Response.json({})),
    ...pipe(
      [FIRST_PULL, SECOND_PULL],
      Arr.flatMap((number) => [
        http.get(`${API}${REPOSITORY}/git/ref/heads/branch-${String(number)}`, () =>
          respond(read({ hub, number }, ({ pushed }) => ({ object: { sha: pushed } }))),
        ),
        http.patch(`${API}${REPOSITORY}/git/refs/heads/branch-${String(number)}`, ({ request }) =>
          respond(pushHead({ hub, number }, request.json())),
        ),
        http.get(`${API}${REPOSITORY}/pulls/${String(number)}`, () =>
          respond(look({ hub, number })),
        ),
      ]),
    ),
  );
};

const landOn = Effect.fn(function* landOn({
  pulls,
  refusesMain = false,
}: Landing): Effect.fn.Return<Landed> {
  const hub = yield* Ref.make<Hub>({ main: "base", pulls });
  const context = yield* Effect.context();
  const respond = Effect.runPromiseWith(context);
  serveHub(hub, respond);
  network.use(
    http.patch(`${API}${REPOSITORY}/git/refs/heads/main`, ({ request }) => {
      if (refusesMain) {
        return Response.json({ message: "Not a fast forward" }, { status: UNPROCESSABLE });
      }
      return respond(push(hub, { body: request.json(), moved: mainMoved }));
    }),
  );
  const moved = yield* fastForward({ scope, batch: BATCH });
  const { pulls: ended } = yield* Ref.get(hub);
  return { moved, pulls: ended };
});

test("GitHub marks every pull request of a batch that lands as merged", () =>
  Effect.runPromise(
    Effect.gen(function* landedBatch() {
      const landed = yield* landOn({ pulls: [proposed(FIRST_PULL), proposed(SECOND_PULL)] });

      expect(landed).toStrictEqual({
        moved: true,
        pulls: [
          { number: FIRST_PULL, pushed: "squash-1", shown: "squash-1", state: "merged" },
          { number: SECOND_PULL, pushed: "squash-2", shown: "squash-2", state: "merged" },
        ],
      });
    }),
  ));

test("a batch that loses the race for main gives every pull request its own commit back", () =>
  Effect.runPromise(
    Effect.gen(function* lostRace() {
      const landed = yield* landOn({
        pulls: [proposed(FIRST_PULL), proposed(SECOND_PULL)],
        refusesMain: true,
      });

      expect(landed).toMatchObject({
        moved: false,
        pulls: [
          { pushed: "head-1", state: "open" },
          { pushed: "head-2", state: "open" },
        ],
      });
    }),
  ));

test("a pull request that gets another commit while its batch lands stays open on that commit", () =>
  Effect.runPromise(
    Effect.gen(function* pushedMeanwhile() {
      const newer = { ...proposed(FIRST_PULL), pushed: "newer", shown: "newer" };
      const landed = yield* landOn({ pulls: [newer, proposed(SECOND_PULL)] });

      expect(landed).toMatchObject({ moved: true, pulls: [newer, { state: "merged" }] });
    }),
  ));

test("a batch dropped after its landing stopped halfway gives every pull request its own commit back", () =>
  Effect.runPromise(
    Effect.gen(function* droppedHalfway() {
      const stopped = { ...proposed(FIRST_PULL), pushed: "squash-1", shown: "squash-1" };
      const hub = yield* Ref.make<Hub>({ main: "base", pulls: [stopped, proposed(SECOND_PULL)] });
      const context = yield* Effect.context();
      serveHub(hub, Effect.runPromiseWith(context));
      network.use(
        http.post(`${API}${REPOSITORY}/issues/99/comments`, () => Response.json({})),
        http.patch(`${API}${REPOSITORY}/pulls/99`, () => Response.json({})),
      );
      yield* abandon({ scope, batch: BATCH, reason: "it changed" });
      const { pulls } = yield* Ref.get(hub);

      expect(pulls).toMatchObject([{ pushed: "head-1" }, { pushed: "head-2" }]);
    }),
  ));

const decodeMessage = Schema.decodeUnknownEffect(Schema.Struct({ message: Schema.String }));

test("a pull request keeps the text of its commits when it lands in a batch", () =>
  Effect.runPromise(
    Effect.gen(function* keepsText() {
      const written = yield* Ref.make<readonly string[]>([]);
      const context = yield* Effect.context();
      const respond = Effect.runPromiseWith(context);
      const created = (body: Promise<unknown>): Effect.Effect<Response> =>
        Effect.promise(() => body).pipe(
          Effect.flatMap(decodeMessage),
          Effect.tap(({ message }) => Ref.update(written, Arr.append(message))),
          Effect.map(({ message }) => Response.json({ sha: `squash of ${message}` })),
          Effect.orDie,
        );
      network.use(
        http.delete(`${API}${BATCH_REF}`, () => Response.json({})),
        http.get(`${API}${REPOSITORY}/branches/main`, () =>
          Response.json({ commit: { sha: "base" } }),
        ),
        http.post(`${API}${REPOSITORY}/git/refs`, () => Response.json({})),
        http.patch(`${API}${BATCH_REF}`, () => Response.json({})),
        http.get(`${API}${REPOSITORY}/compare/*`, () => Response.json({ files: [] })),
        http.post(`${API}${REPOSITORY}/merges`, () =>
          Response.json({ commit: { tree: { sha: "tree" } }, parents: [{ sha: "base" }] }),
        ),
        http.post(`${API}${REPOSITORY}/git/commits`, ({ request }) =>
          respond(created(request.json())),
        ),
        http.post(`${API}${REPOSITORY}/pulls`, () =>
          Response.json({ number: 99, head: { sha: "tip" }, created_at: "2026-11-27T00:10:00Z" }),
        ),
        ...pipe(
          [FIRST_PULL, SECOND_PULL],
          Arr.map((number) =>
            http.get(`${API}${REPOSITORY}/pulls/${String(number)}/commits`, () =>
              Response.json([{ commit: { message: `subject\n\nwhy ${String(number)}` } }]),
            ),
          ),
        ),
      );
      yield* openBatch({ scope, pulls: [pull(FIRST_PULL), pull(SECOND_PULL)] });
      const messages = yield* Ref.get(written);

      expect(messages).toStrictEqual(["change 1 (#1)\n\nwhy 1", "change 2 (#2)\n\nwhy 2"]);
    }),
  ));
