import { expect, it } from "@effect/vitest";
import { Array as Arr, Effect, pipe } from "effect";

import { readMemory } from "./memory-read.server.ts";
import { writeMemory } from "./memory-write.server.ts";
import { watashiProfile } from "./profile-read.server.ts";

const { resetDatabase, provided } = watashi;

/** @hime5 watashi-mcp.manage-memory.memory-store.test.writer */
const writer = { actor: "test" };

it.effect("概要をまだ作っていなければ、その旨を返す", () =>
  provided(
    Effect.gen(function* readsUnbuiltProfile() {
      yield* resetDatabase;
      const profile = yield* watashiProfile({});

      expect(profile).toStrictEqual({
        document: "# USER.md\n\nThe profile has not been built yet.\n",
      });
    }),
  ),
);

/** @hime5 watashi-mcp.manage-memory.memory-store.test.bicycle */
const bicycle = { project: "assistant", name: "bicycle" } as const;

it.effect("作業メモは無ければ作り、あれば渡した項目だけを置き換える", () =>
  provided(
    Effect.gen(function* upsertsMemory() {
      yield* resetDatabase;
      yield* writeMemory(writer)({
        ...bicycle,
        description: "自転車",
        content: "クロスバイクを買った",
      });
      yield* writeMemory(writer)({ ...bicycle, content: "GIANT ESCAPE R3" });
      const read = yield* readMemory(bicycle);

      expect(read).toMatchObject({
        total: 1,
        items: [{ store: "memory", description: "自転車", content: "GIANT ESCAPE R3" }],
      });
    }),
  ),
);

/** @hime5 watashi-mcp.manage-memory.memory-store.test.week */
const week = { project: "個人PJ", name: "weekly-2026-11-16" } as const;

/** @hime5 watashi-mcp.manage-memory.memory-store.test.week-view */
const weekView = [
  { type: "Headline", text: "監査をまとめた週" },
  { type: "Point", theme: "CI", text: "マージキューを通るようになった", days: "水" },
] as const;

it.effect("作業メモに表示の部品を持たせ、内容を変えても表示は残る", () =>
  provided(
    Effect.gen(function* keepsView() {
      yield* resetDatabase;
      yield* writeMemory(writer)({
        ...week,
        description: "監査をまとめた週",
        content: "監査をまとめた",
        view: weekView,
      });
      yield* writeMemory(writer)({ ...week, content: "監査を4つにまとめた" });
      const read = yield* readMemory(week);

      expect(read).toMatchObject({
        items: [{ content: "監査を4つにまとめた", view: weekView }],
      });
    }),
  ),
);

it.effect("無い作業メモは取り消せない", () =>
  provided(
    Effect.gen(function* refusesRetract() {
      yield* resetDatabase;
      const failure = yield* Effect.flip(
        writeMemory(writer)({ ...bicycle, retract: true, reason: "不要" }),
      );

      expect(failure).toMatchObject({ _tag: "MemoryNotFound" });
    }),
  ),
);

/** @hime5 watashi-mcp.manage-memory.memory-store.test.long-term */
const LONG_TERM = "あいうえおかきくけこさしすせそたちつてとなにぬねの";

it.effect("LIKE のパターン長の上限を超える検索語でも、先頭部分で探して失敗しない", () =>
  provided(
    Effect.gen(function* searchesLongTerm() {
      yield* resetDatabase;
      yield* writeMemory(writer)({
        project: "assistant",
        name: "kana",
        description: "かな",
        content: LONG_TERM,
      });
      const found = yield* readMemory({ query: LONG_TERM });

      expect(found).toMatchObject({ total: 1 });
    }),
  ),
);

const memo = (name: string, description: string, content: string) =>
  ({ project: "assistant", name, description, content }) as const;

/** @hime5 watashi-mcp.manage-memory.memory-store.test.write-wildcards */
const writeWildcards = Effect.gen(function* writesWildcards() {
  yield* resetDatabase;
  yield* Effect.forEach(
    [
      memo("juice", "果汁", "果汁 100% のジュース"),
      memo("snake", "snake_case", "名前の付け方"),
      memo("plain", "ただの記録", "記号を含まない"),
    ],
    writeMemory(writer),
    { concurrency: 1 },
  );
});

it.effect("検索語の % と _ は文字として探し、すべての記録には当たらない", () =>
  provided(
    Effect.gen(function* searchesWildcards() {
      yield* writeWildcards;
      const percentMemos = yield* readMemory({ query: "%" });
      const underscoreMemos = yield* readMemory({ query: "_" });

      expect(percentMemos).toMatchObject({ total: 1 });
      expect(underscoreMemos).toMatchObject({ total: 1 });
    }),
  ),
);

it.effect("書き換えた記録も % と _ を文字として探す", () =>
  provided(
    Effect.gen(function* searchesUpdated() {
      yield* writeWildcards;
      yield* writeMemory(writer)(memo("plain", "ただの記録", "a_b を含むようになった"));
      const updated = yield* readMemory({ query: "_" });

      expect(updated).toMatchObject({ total: 2 });
    }),
  ),
);

/** @hime5 watashi-mcp.manage-memory.memory-store.test.memos */
const MEMOS = 2;

it.effect("同時に作った作業メモは別々の id を受け取る", () =>
  provided(
    Effect.gen(function* createsMemosAtOnce() {
      yield* resetDatabase;
      const results = yield* Effect.all(
        [
          writeMemory(writer)(memo("first", "同時に書くメモ", "first")),
          writeMemory(writer)(memo("second", "同時に書くメモ", "second")),
        ],
        { concurrency: "unbounded" },
      );
      const refs = pipe(
        results,
        Arr.flatMap((result) => result.written),
      );

      expect(Arr.dedupe(refs)).toHaveLength(MEMOS);
    }),
  ),
);
