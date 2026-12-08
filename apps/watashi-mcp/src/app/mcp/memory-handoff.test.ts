import { expect, it } from "@effect/vitest";
import { Effect } from "effect";

import {
  readMemory,
  unrestrictMemory,
  writeMemory,
} from "#/features/manage-memory/index.test.support.ts";

import { resetDatabase, provided } from "./d1.test.support.ts";

/** @hime5 watashi-mcp.memory-handoff.test.writer */
const writer = { actor: "test" };

/** @hime5 watashi-mcp.memory-handoff.test.nda */
const nda = { project: "案件", name: "kickoff", group: "grp-a" } as const;

/** @hime5 watashi-mcp.memory-handoff.test.write-nda */
const writeNda = Effect.gen(function* writesNda() {
  yield* resetDatabase;
  yield* writeMemory(writer)({
    ...nda,
    description: "初回の打ち合わせ",
    content: "方針を決めた",
    kind: "decision",
    asOf: "2026-11-29",
    tags: ["nda"],
  });
  yield* writeMemory(writer)({
    project: "個人PJ",
    name: "open-note",
    description: "公開メモ",
    content: "方針の話",
  });
});

it.effect("制限付きのメモは group を渡さない検索に出ず、渡すと出る", () =>
  provided(
    Effect.gen(function* hidesRestricted() {
      yield* writeNda;
      const without = yield* readMemory({ query: "方針" });

      expect(without).toMatchObject({ total: 1, items: [{ name: "open-note" }] });

      const withGroup = yield* readMemory({ query: "方針", group: "grp-a" });

      expect(withGroup).toMatchObject({ total: 2 });

      const wrong = yield* readMemory({ query: "方針", group: "grp-b" });

      expect(wrong).toMatchObject({ total: 1 });
    }),
  ),
);

it.effect("制限付きのメモは group なしでは名前を指しても読めず、書き換えも取り消しもできない", () =>
  provided(
    Effect.gen(function* refusesWithoutGroup() {
      yield* writeNda;
      const read = yield* Effect.flip(readMemory({ project: "案件", name: "kickoff" }));

      expect(read).toMatchObject({ _tag: "MemoryRestricted" });

      const write = yield* Effect.flip(
        writeMemory(writer)({ project: "案件", name: "kickoff", content: "上書き" }),
      );

      expect(write).toMatchObject({ _tag: "MemoryRestricted" });

      const retract = yield* Effect.flip(
        writeMemory(writer)({ project: "案件", name: "kickoff", retract: true, reason: "x" }),
      );

      expect(retract).toMatchObject({ _tag: "MemoryRestricted" });

      const read2 = yield* readMemory(nda);

      expect(read2).toMatchObject({ items: [{ content: "方針を決めた", group: "grp-a" }] });
    }),
  ),
);

it.effect("古い版へ戻しても制限は外れず、unrestrict で外せる", () =>
  provided(
    Effect.gen(function* keepsGroupOnRestore() {
      yield* writeNda;
      yield* writeMemory(writer)({ ...nda, content: "方針を変えた" });
      yield* writeMemory(writer)({ ...nda, restoreTo: 1 });
      const restored = yield* readMemory(nda);

      expect(restored).toMatchObject({ items: [{ content: "方針を決めた", group: "grp-a" }] });

      const refused = yield* Effect.flip(
        unrestrictMemory(writer)({ project: "案件", name: "kickoff", group: "grp-b" }),
      );

      expect(refused).toMatchObject({ _tag: "MemoryRestricted" });

      yield* unrestrictMemory(writer)({ project: "案件", name: "kickoff", group: "grp-a" });
      const open = yield* readMemory({ project: "案件", name: "kickoff" });

      expect(open).toMatchObject({ items: [{ name: "kickoff" }] });
    }),
  ),
);

it.effect("finding は出典と asOf を、decision は asOf を求める", () =>
  provided(
    Effect.gen(function* validatesKinds() {
      yield* resetDatabase;
      const base = { project: "調査", name: "pricing", description: "価格", content: "安い" };
      const noSource = yield* Effect.flip(
        writeMemory(writer)({ ...base, kind: "finding", asOf: "2026-11-29" }),
      );

      expect(noSource).toMatchObject({ _tag: "InvalidRecord" });

      const noDate = yield* Effect.flip(writeMemory(writer)({ ...base, kind: "decision" }));

      expect(noDate).toMatchObject({ _tag: "InvalidRecord" });

      yield* writeMemory(writer)({
        ...base,
        kind: "finding",
        asOf: "2026-11-29",
        sources: [{ url: "https://example.com/pricing", title: "料金" }],
        tags: ["cloudflare", "pricing"],
      });
      const read = yield* readMemory({ project: "調査", name: "pricing" });

      expect(read).toMatchObject({
        items: [
          {
            kind: "finding",
            asOf: "2026-11-29",
            tags: ["cloudflare", "pricing"],
            sources: [{ url: "https://example.com/pricing", title: "料金" }],
          },
        ],
      });
    }),
  ),
);

/** @hime5 watashi-mcp.memory-handoff.test.seed-kinds */
const seedKinds = Effect.gen(function* seedsKinds() {
  yield* resetDatabase;
  const base = { project: "調査", description: "d", content: "c" };
  yield* writeMemory(writer)({
    ...base,
    name: "a",
    kind: "finding",
    asOf: "2026-11-29",
    sources: [{ url: "https://example.com/a" }],
    tags: ["alpha"],
  });
  yield* writeMemory(writer)({ ...base, name: "b", kind: "decision", asOf: "2026-11-29" });
  yield* writeMemory(writer)({ ...base, name: "c", tags: ["alpha", "beta"] });
});

it.effect("kind と tag で絞り、tags の語でも探せる", () =>
  provided(
    Effect.gen(function* filtersByKindAndTag() {
      yield* seedKinds;
      const findings = yield* readMemory({ kind: "finding" });

      expect(findings).toMatchObject({ total: 1, items: [{ name: "a" }] });

      const tagged = yield* readMemory({ tag: "alpha" });

      expect(tagged).toMatchObject({ total: 2 });

      const byTagText = yield* readMemory({ query: "beta" });

      expect(byTagText).toMatchObject({ total: 1, items: [{ name: "c" }] });
    }),
  ),
);

it.effect("detail: index は本文を返さない", () =>
  provided(
    Effect.gen(function* indexesWithoutContent() {
      yield* seedKinds;
      const index = yield* readMemory({ tag: "beta", detail: "index" });

      expect(index).toMatchObject({
        items: [{ name: "c", kind: "note", tags: ["alpha", "beta"] }],
      });
      expect(index).not.toHaveProperty("items.0.content");
    }),
  ),
);
