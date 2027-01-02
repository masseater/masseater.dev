import { expect, it } from "@effect/vitest";
import { Array as Arr, Effect, pipe } from "effect";

import { routeLifeRead } from "./life-read-route.server.ts";
import { writeLife } from "./life-write.server.ts";

const { resetDatabase, provided, sql } = watashi;

/** @hime5 watashi-mcp.life-fact.test.writer */
const writer = { actor: "test" };

/** @hime5 watashi-mcp.life-fact.test.home */
const HOME = "住まい";

const home = (statement: string, since: string) =>
  ({ record: "profile_fact", source: "said", topic: HOME, statement, since }) as const;

/** @hime5 watashi-mcp.life-fact.test.ikebukuro */
const ikebukuro = home("池袋に住んでいる", "2020-04");

/** @hime5 watashi-mcp.life-fact.test.refuse-shinjuku */
const REFUSE_SHINJUKU = `CREATE TRIGGER refuse_shinjuku BEFORE INSERT ON life_record
WHEN NEW.record = 'profile_fact' AND NEW.body LIKE '%新宿%'
BEGIN SELECT RAISE(ABORT, 'refused by the test'); END`;

const typesOf = (notices: readonly Readonly<{ type: string }>[]): readonly string[] =>
  pipe(
    notices,
    Arr.map((notice) => notice.type),
  );

/** @hime5 watashi-mcp.life-fact.test.home-now */
const homeNow = routeLifeRead({ record: "profile_fact", topics: [HOME], asOf: "2025-01" });

/** @hime5 watashi-mcp.life-fact.test.move-to-shinjuku */
const moveToShinjuku = writeLife(writer)([home("新宿に住んでいる", "2024-04")]);

/** @hime5 watashi-mcp.life-fact.test.refused-move */
const refusedMove = sql(REFUSE_SHINJUKU).pipe(
  Effect.andThen(Effect.flip(moveToShinjuku)),
  Effect.tap(() => sql("DROP TRIGGER refuse_shinjuku")),
);

/** @hime5 watashi-mcp.life-fact.test.first-revision-only */
const FIRST_REVISION_ONLY = 1;

it.effect("期間の閉じた事実を足しても、今の事実は終わらない", () =>
  provided(
    Effect.gen(function* keepsOpenFact() {
      yield* resetDatabase;
      yield* writeLife(writer)([ikebukuro]);
      const trip = yield* writeLife(writer)([
        { ...home("大阪に長く出張していた", "2022-01"), until: "2022-03" },
      ]);

      expect(typesOf(trip.notices)).not.toContain("replaced");

      const later = yield* homeNow;

      expect(later).toMatchObject({ total: 1, items: [{ statement: "池袋に住んでいる" }] });
    }),
  ),
);

it.effect("新しい事実を書けなければ、今の事実も終わらせない", () =>
  provided(
    Effect.gen(function* endsAndAddsTogether() {
      yield* resetDatabase;
      const first = yield* writeLife(writer)([ikebukuro]);
      const failure = yield* refusedMove;

      expect(failure).toMatchObject({ _tag: "StorageFailed" });

      const ref = yield* Effect.fromOption(Arr.head(first.written));
      const history = yield* routeLifeRead({ ref, revisions: true });

      expect(history).toHaveProperty("revisions.length", FIRST_REVISION_ONLY);

      const now = yield* homeNow;

      expect(now).toMatchObject({ total: 1, items: [{ statement: "池袋に住んでいる" }] });
    }),
  ),
);
