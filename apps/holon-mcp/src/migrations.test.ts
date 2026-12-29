import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { layer } from "@effect/vitest";
import { holonMigrations } from "@r_masseater/holon";
import { makeD1 } from "@r_masseater/kelvorin";
import { Array as Arr, Effect, FileSystem, Path, Schema, String as Str, pipe } from "effect";
import { beforeEach, expect } from "vite-plus/test";

import { MIGRATIONS } from "./migrations.ts";

/** @hime5 holon-mcp.migrations.test.directory */
const DIRECTORY = new URL(`../${MIGRATIONS}/`, import.meta.url);

/** @hime5 holon-mcp.migrations.test.clear */
const CLEAR = "20261229033000_clear_old_requests";

/** @hime5 holon-mcp.migrations.test.d1 */
const d1 = makeD1({
  migrations: DIRECTORY.href,
  tables: ["outputs", "entries", "attempts", "requests", "member_roles", "roles", "members"],
});

/** @hime5 holon-mcp.migrations.test.rows */
const ROWS = [
  "INSERT INTO roles (name, kind, takes) VALUES ('triage', 'worker', 'a')",
  "INSERT INTO members (name, created_at) VALUES ('claude', 1), ('legacy', 1)",
  "INSERT INTO requests (id, director, verified_sender, text, role, state, attempt, created_at) VALUES (5566, 'claude', 'a', 'old', 'triage', 'done', 1, 10), (5567, 'claude', 'a', 'new', 'triage', 'done', 1, 11)",
  "INSERT INTO attempts (request_id, number, member, taken_at, reported_at) VALUES (5566, 1, 'claude', 12, 12), (5567, 1, 'claude', 13, 13)",
  "INSERT INTO entries (request_id, number, kind, author, text, at) VALUES (5566, 1, 'result', 'claude', 'old', 12), (5567, 1, 'result', 'claude', 'new', 13)",
  "INSERT INTO outputs (request_id, url, attempt, at) VALUES (5566, 'https://example.com/old', 1, 12), (5567, 'https://example.com/new', 1, 13)",
];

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

const clearedLines = Effect.fn(function* clearedLines(query: string) {
  const database = yield* d1.database;
  const clear = yield* sqlOf(DIRECTORY.pathname, CLEAR);
  const statements = pipe(
    [...ROWS, ...Str.split(clear, "--> statement-breakpoint")],
    Arr.map((sql) => database.prepare(sql)),
  );
  yield* Effect.promise(() => database.batch(statements));
  return yield* linesOf(query);
});

beforeEach(() => Effect.runPromise(d1.resetDatabase));

layer(nodeServices)("the clearing of the old requests", (it) => {
  it.effect("leaves only what came after it", () =>
    Effect.gen(function* left() {
      const lines = yield* clearedLines(
        "SELECT 'request ' || id AS line FROM requests UNION ALL SELECT 'attempt ' || request_id FROM attempts UNION ALL SELECT 'entry ' || request_id FROM entries UNION ALL SELECT 'output ' || request_id FROM outputs",
      );

      expect(lines).toStrictEqual(["request 5567", "attempt 5567", "entry 5567", "output 5567"]);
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
