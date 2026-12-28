import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { layer } from "@effect/vitest";
import { holonMigrations } from "@r_masseater/holon";
import { makeD1 } from "@r_masseater/kelvorin";
import { Array as Arr, Effect, FileSystem, Path, Schema, String as Str, pipe } from "effect";
import { beforeEach, expect } from "vite-plus/test";

import { MIGRATIONS } from "./migrations.ts";

/** @hime5 holon-mcp.migrations.test.directory */
const DIRECTORY = new URL(`../${MIGRATIONS}/`, import.meta.url);

/** @hime5 holon-mcp.migrations.test.move */
const MOVE = "20261228160000_move_claude_requests";

/** @hime5 holon-mcp.migrations.test.d1 */
const d1 = makeD1({
  migrations: DIRECTORY.href,
  tables: [
    "outputs",
    "entries",
    "attempts",
    "requests",
    "member_roles",
    "roles",
    "members",
    "claude_requests",
  ],
});

/** @hime5 holon-mcp.migrations.test.old-rows */
const OLD_ROWS = `
INSERT INTO claude_requests (id, text, sender, created_at, taken_at, thread_url, reply, replied_at, project, schedule_id, slot, client, declared_from) VALUES
(1, 'answered', 'owner@example.com', 10, 20, 'https://claude.ai/code/session_1', 'finished', 30, NULL, NULL, NULL, 'Claude', 'https://claude.ai/chat/1'),
(2, 'taken only', 'owner@example.com', 11, 21, NULL, NULL, NULL, 'news', 'daily', 7, NULL, NULL),
(3, 'untaken', 'exposure-check', 12, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
(5, 'odd places', 'owner@example.com', 13, NULL, 'thread 5', 'fine', 33, NULL, NULL, NULL, 'Muse', 'a chat')`;

const sqlOf = Effect.fn(function* sqlOf(directory: string, migration: string) {
  const files = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  return yield* files.readFileString(path.join(directory, migration, "migration.sql"));
});

/** @hime5 holon-mcp.migrations.test.line */
const Line = Schema.Struct({ line: Schema.String });

const linesOf = Effect.fn(function* linesOf(query: string) {
  const database = yield* d1.database;
  const { results } = yield* Effect.promise(() => database.prepare(query).all());
  const rows = yield* pipe(Line, Schema.Array, Schema.decodeUnknownEffect)(results);
  return pipe(
    rows,
    Arr.map(({ line }) => line),
  );
});

/** @hime5 holon-mcp.migrations.test.moved */
const moved = Effect.gen(function* moved() {
  const database = yield* d1.database;
  const move = yield* sqlOf(DIRECTORY.pathname, MOVE);
  const statements = pipe(
    [OLD_ROWS, ...Str.split(move, "--> statement-breakpoint")],
    Arr.map((sql) => database.prepare(sql)),
  );
  yield* Effect.promise(() => database.batch(statements));
});

const movedLines = Effect.fn(function* movedLines(query: string) {
  yield* moved;
  return yield* linesOf(query);
});

beforeEach(() => Effect.runPromise(d1.resetDatabase));

layer(nodeServices)("the move of the old requests", (it) => {
  it.effect("keeps the number, the text and the state of every request", () =>
    Effect.gen(function* requests() {
      const lines = yield* movedLines(
        "SELECT concat_ws(' | ', id, text, role, state, attempt, created_at) AS line FROM requests ORDER BY id",
      );

      expect(lines).toStrictEqual([
        "1 | answered | triage | done | 1 | 10",
        "2 | taken only | triage | failed | 1 | 11",
        "3 | untaken | triage | queued | 0 | 12",
        "5 | odd places | triage | done | 1 | 13",
      ]);
    }),
  );

  it.effect("keeps who sent a request and from where", () =>
    Effect.gen(function* senders() {
      const lines = yield* movedLines(
        "SELECT concat_ws(' | ', id, director, verified_sender, ifnull(director_url, '-'), ifnull(client, '-'), ifnull(project, '-'), ifnull(key, '-')) AS line FROM requests ORDER BY id",
      );

      expect(lines).toStrictEqual([
        "1 | legacy | owner@example.com | https://claude.ai/chat/1 | Claude | - | -",
        "2 | legacy | owner@example.com | - | - | news | daily:7",
        "3 | exposure-check | exposure-check | - | - | - | -",
        "5 | legacy | owner@example.com | - | Muse | - | -",
      ]);
    }),
  );
});

layer(nodeServices)("the move of the old replies", (it) => {
  it.effect("records who took a request and when it ended", () =>
    Effect.gen(function* attempts() {
      const lines = yield* movedLines(
        "SELECT concat_ws(' | ', request_id, number, member, ifnull(url, '-'), taken_at, reported_at, ended_at) AS line FROM attempts ORDER BY request_id",
      );

      expect(lines).toStrictEqual([
        "1 | 1 | claude | https://claude.ai/code/session_1 | 20 | 30 | 30",
        "2 | 1 | claude | - | 21 | 21 | 21",
        "5 | 1 | claude | - | 33 | 33 | 33",
      ]);
    }),
  );

  it.effect("writes the reply and every place that is not a URL into the history", () =>
    Effect.gen(function* entries() {
      const lines = yield* movedLines(
        "SELECT concat_ws(' | ', request_id, number, kind, author, text, at) AS line FROM entries ORDER BY seq",
      );

      expect(lines).toStrictEqual([
        "1 | 1 | take | claude |  | 20",
        "1 | 2 | result | claude | finished | 30",
        "2 | 1 | take | claude |  | 21",
        "2 | 2 | failure | claude | 結果は記録されていない | 21",
        "5 | 1 | note | legacy | 送り元: a chat | 13",
        "5 | 2 | take | claude |  | 33",
        "5 | 3 | note | claude | スレッド: thread 5 | 33",
        "5 | 4 | result | claude | fine | 33",
      ]);
    }),
  );

  it.effect("leaves nothing of the past unread", () =>
    Effect.gen(function* unread() {
      const lines = yield* movedLines(
        "SELECT name AS line FROM members WHERE min(replies_seq, requests_seq) < (SELECT max(seq) FROM entries)",
      );

      expect(lines).toStrictEqual([]);
    }),
  );
});

layer(nodeServices)("the migrations of the package", (it) => {
  it.effect("are applied to the database as they are", () =>
    Effect.gen(function* same() {
      const files = yield* FileSystem.FileSystem;
      const names = yield* files.readDirectory(holonMigrations());
      const inPackage = pipe(
        names,
        Arr.map((name) => sqlOf(holonMigrations(), name)),
      );
      const here = pipe(
        names,
        Arr.map((name) => sqlOf(DIRECTORY.pathname, name)),
      );
      const packaged = yield* Effect.all(inPackage, { concurrency: 1 });
      const applied = yield* Effect.all(here, { concurrency: 1 });

      expect(packaged).toContainEqual(expect.stringContaining("CREATE TABLE `requests`"));
      expect(applied).toStrictEqual(packaged);
    }),
  );
});
