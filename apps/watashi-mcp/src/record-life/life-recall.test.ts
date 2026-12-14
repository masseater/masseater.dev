import { expect, it } from "@effect/vitest";
import { Effect } from "effect";

import { readMemoryAsOwner, writeMemory } from "#/manage-memory/index.server.ts";

import { routeLifeRead } from "./life-read-route.server.ts";
import { lifeRecall } from "./life-recall.server.ts";
import { writeLife } from "./life-write.server.ts";

const { resetDatabase, provided, SAMPLE_BOOK: book } = watashi;

/** @hime5 watashi-mcp.record-life.life-recall.test.writer */
const writer = { actor: "test" };

/** @hime5 watashi-mcp.record-life.life-recall.test.night */
const NIGHT = "2026-11-08";

/** @hime5 watashi-mcp.record-life.life-recall.test.night-memory */
const night = {
  record: "life_event",
  source: "said",
  text: "夜、田中と池袋で飲んでた",
  at: NIGHT,
  kind: "met",
  people: ["田中"],
  place: "池袋",
  values: { drinks: 5 },
} as const;

/** @hime5 watashi-mcp.record-life.life-recall.test.write-night */
const writeNight = resetDatabase.pipe(Effect.andThen(writeLife(writer)([night])));

it.effect("語彙と振り返りの材料を返す", () =>
  provided(
    Effect.gen(function* readsOverview() {
      yield* writeNight;
      yield* writeLife(writer)([
        { ...book, status: "doing" },
        { record: "todo", source: "said", title: "確定申告" },
      ]);
      const vocabulary = yield* routeLifeRead({ record: "event_kind" });

      expect(vocabulary).toMatchObject({ metrics: [{ metric: "drinks", count: 1 }] });

      const digest = yield* routeLifeRead({ record: "digest", from: "2026-11-02", to: NIGHT });

      expect(digest).toMatchObject({ kindCounts: { met: 1 } });
    }),
  ),
);

it.effect("人生の記録と作業メモを store で分けて返す", () =>
  provided(
    Effect.gen(function* separatesStores() {
      yield* writeNight;
      yield* writeMemory(writer)({
        project: "assistant",
        name: "drinks",
        description: "池袋の飲み",
        content: "池袋でよく飲む",
      });
      const life = yield* lifeRecall({ question: "池袋" });

      expect(life).toMatchObject({ total: 1 });

      const memos = yield* readMemoryAsOwner({ query: "池袋" });

      expect(memos).toMatchObject({ total: 1 });
    }),
  ),
);

it.effect("検索語の % は文字として探し、すべての記録には当たらない", () =>
  provided(
    Effect.gen(function* searchesPercent() {
      yield* resetDatabase;
      yield* writeMemory(writer)({
        project: "assistant",
        name: "juice",
        description: "果汁",
        content: "果汁 100% のジュース",
      });
      yield* writeLife(writer)([night, { ...night, text: "50% オフの夜" }]);
      const found = yield* lifeRecall({ question: "%" });

      expect(found).toMatchObject({ total: 1 });
    }),
  ),
);
