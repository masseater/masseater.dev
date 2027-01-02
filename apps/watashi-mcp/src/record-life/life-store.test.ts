import { expect, it } from "@effect/vitest";
import { Array as Arr, Effect, pipe } from "effect";

import type { Database } from "#/db/index.server.ts";
import type { StorageFailed } from "#/db/index.ts";
import { findRecord, insertRecord, replaceRecord, snapshotOf } from "#/life-record/index.server.ts";

import { routeLifeRead } from "./life-read-route.server.ts";
import { lifeTrend } from "./life-trend.server.ts";
import { writeLife } from "./life-write.server.ts";

const { resetDatabase, provided, SAMPLE_BOOK: book } = watashi;

/** @hime5 watashi-mcp.life-store.test.writer */
const writer = { actor: "test" };

/** @hime5 watashi-mcp.life-store.test.night */
const NIGHT = "2026-11-08";

/** @hime5 watashi-mcp.life-store.test.all-drinks */
const ALL_DRINKS = 5;

/** @hime5 watashi-mcp.life-store.test.fixed-drinks */
const FIXED_DRINKS = 3;

/** @hime5 watashi-mcp.life-store.test.yen */
const YEN = 6000;

/** @hime5 watashi-mcp.life-store.test.revisions-after-retract */
const REVISIONS_AFTER_RETRACT = 4;

/** @hime5 watashi-mcp.life-store.test.first-revision */
const FIRST_REVISION = 1;

/** @hime5 watashi-mcp.life-store.test.drinking-night */
const drinkingNight = {
  record: "life_event",
  source: "said",
  text: "夜、田中と池袋で飲んでた。ビール3杯とハイボール2杯で6000円",
  at: NIGHT,
  timeOfDay: "evening",
  kind: "met",
  people: ["田中"],
  place: "池袋",
  values: { drinks: ALL_DRINKS, yen: YEN },
} as const;

const typesOf = (notices: readonly Readonly<{ type: string }>[]): readonly string[] =>
  pipe(
    notices,
    Arr.map((notice) => notice.type),
  );

/** @hime5 watashi-mcp.life-store.test.drinks-on-night */
const drinksOnNight = lifeTrend({ metric: "drinks", from: NIGHT, to: NIGHT });

/** @hime5 watashi-mcp.life-store.test.write-night */
const writeNight = resetDatabase.pipe(
  Effect.andThen(writeLife(writer)([drinkingNight])),
  Effect.map((result) => result.written),
  Effect.flatMap((written) => Effect.fromOption(Arr.head(written))),
);

it.effect("初めての kind と指標を登録して知らせる", () =>
  provided(
    Effect.gen(function* registersVocabulary() {
      yield* resetDatabase;
      const result = yield* writeLife(writer)([drinkingNight]);

      expect(result.written).toHaveLength(FIRST_REVISION);
      expect(typesOf(result.notices)).toStrictEqual(["new_kind", "new_metric", "new_metric"]);
    }),
  ),
);

it.effect("書いた出来事を日付の精度つきで読める", () =>
  provided(
    Effect.gen(function* readsWithPrecision() {
      const ref = yield* writeNight;
      const read = yield* routeLifeRead({ record: "life_event", people: ["田中"] });

      expect(read).toMatchObject({
        total: FIRST_REVISION,
        items: [{ ref, source: "said", at: { date: NIGHT, precision: "day" } }],
      });
    }),
  ),
);

it.effect("直した値と、前のリビジョンに戻した値で集計する", () =>
  provided(
    Effect.gen(function* fixesAndRestores() {
      const ref = yield* writeNight;
      yield* writeLife(writer)([{ ref, values: { drinks: FIXED_DRINKS, yen: YEN } }]);
      const fixed = yield* drinksOnNight;

      expect(fixed).toMatchObject({ total: FIXED_DRINKS });

      yield* writeLife(writer)([{ ref, restoreTo: FIRST_REVISION }]);
      const restored = yield* drinksOnNight;

      expect(restored).toMatchObject({ total: ALL_DRINKS });
    }),
  ),
);

it.effect("取り消した記録は一覧から消え、リビジョンには残る", () =>
  provided(
    Effect.gen(function* retractsRecord() {
      const ref = yield* writeNight;
      yield* writeLife(writer)([{ ref, values: { drinks: FIXED_DRINKS, yen: YEN } }]);
      yield* writeLife(writer)([{ ref, restoreTo: FIRST_REVISION }]);
      yield* writeLife(writer)([{ ref, retract: true, reason: "書き間違い" }]);
      const listed = yield* routeLifeRead({ record: "life_event" });

      expect(listed).toMatchObject({ total: 0 });

      const history = yield* routeLifeRead({ ref, revisions: true });

      expect(history).toHaveProperty("revisions.length", REVISIONS_AFTER_RETRACT);
    }),
  ),
);

/** @hime5 watashi-mcp.life-store.test.sleep-kind */
const sleepKind = {
  record: "event_kind",
  kind: "sleep",
  valuesSchema: {
    type: "object",
    additionalProperties: false,
    properties: { sleep_hours: { type: "number", minimum: 0 } },
  },
} as const;

it.effect("valuesSchema に合わない値は書けない", () =>
  provided(
    Effect.gen(function* rejectsValues() {
      yield* resetDatabase;
      yield* writeLife(writer)([sleepKind]);
      const failure = yield* Effect.flip(
        writeLife(writer)([
          {
            record: "life_event",
            source: "said",
            text: "寝た",
            at: NIGHT,
            kind: "sleep",
            values: { sleep_hours: "長め" },
          },
        ]),
      );

      expect(failure).toMatchObject({ _tag: "InvalidRecord" });
    }),
  ),
);

const home = (statement: string, since: string) =>
  ({ record: "profile_fact", source: "said", topic: "住まい", statement, since }) as const;

it.effect("新しい事実は同じ topic の今の事実を終わらせる", () =>
  provided(
    Effect.gen(function* replacesFact() {
      yield* resetDatabase;
      yield* writeLife(writer)([home("池袋に住んでいる", "2020-04")]);
      const moved = yield* writeLife(writer)([home("新宿に住んでいる", "2024-04")]);

      expect(typesOf(moved.notices)).toContain("replaced");

      const past = yield* routeLifeRead({
        record: "profile_fact",
        topics: ["住まい"],
        asOf: "2022-06",
      });

      expect(past).toMatchObject({ total: 1, items: [{ statement: "池袋に住んでいる" }] });
    }),
  ),
);

it.effect("同じ作品は更新として扱う", () =>
  provided(
    Effect.gen(function* updatesMedia() {
      yield* resetDatabase;
      const first = yield* writeLife(writer)([{ ...book, status: "doing" }]);
      const second = yield* writeLife(writer)([{ ...book, status: "done" }]);

      expect(second.written).toStrictEqual(first.written);
      expect(typesOf(second.notices)).toContain("updated_existing");
    }),
  ),
);

it.effect("作品の種類に無い ID は書けない", () =>
  provided(
    Effect.gen(function* rejectsForeignIds() {
      yield* resetDatabase;
      const failure = yield* Effect.flip(
        writeLife(writer)([{ ...book, ids: { steamAppId: "570" } }]),
      );

      expect(failure).toMatchObject({ _tag: "InvalidRecord" });

      const written = yield* writeLife(writer)([{ ...book, ids: { isbn: "9784152098702" } }]);

      expect(written.written).toHaveLength(FIRST_REVISION);
    }),
  ),
);

it.effect("同じ記録を同時に直すと、リビジョンが続き番号で残る", () =>
  provided(
    Effect.gen(function* replacesAtOnce() {
      yield* resetDatabase;
      const id = yield* insertRecord(writer)({
        record: "todo",
        source: "said",
        body: { title: "洗濯", status: "open", priority: "normal" },
      });
      const entry = yield* findRecord({ record: "todo", id });
      const retitle = (title: string): Effect.Effect<void, StorageFailed, Database> =>
        replaceRecord(writer)({
          entry,
          snapshot: { ...snapshotOf(entry), body: { ...entry.body, title } },
          op: "update",
        });
      yield* Effect.all([retitle("洗濯と乾燥"), retitle("洗濯とアイロン")], {
        concurrency: "unbounded",
      });
      const history = yield* routeLifeRead({ ref: `todo:${id}`, revisions: true });

      expect(history).toMatchObject({ revisions: [{ rev: 3 }, { rev: 2 }, { rev: 1 }] });
    }),
  ),
);
