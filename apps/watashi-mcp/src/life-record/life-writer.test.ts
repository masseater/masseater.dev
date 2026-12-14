import { expect, it } from "@effect/vitest";
import { Array as Arr, Effect } from "effect";

import { insertRecord } from "./life-writer.server.ts";

const { resetDatabase, provided } = watashi;

/** @hime5 watashi-mcp.life-writer.test.writer */
const writer = { actor: "test" };

/** @hime5 watashi-mcp.life-writer.test.writers */
const WRITERS = 2;

/** @hime5 watashi-mcp.life-writer.test.at-once */
const AT_ONCE = { concurrency: WRITERS } as const;

const todo = (title: string) =>
  ({
    record: "todo",
    source: "said",
    body: { title, status: "open", priority: "normal" },
  }) as const;

it.effect("同時に足した記録は別々の id を受け取る", () =>
  provided(
    Effect.gen(function* insertsAtOnce() {
      yield* resetDatabase;
      const ids = yield* Effect.all(
        [insertRecord(writer)(todo("洗濯")), insertRecord(writer)(todo("掃除"))],
        AT_ONCE,
      );

      expect(Arr.dedupe(ids)).toHaveLength(WRITERS);
    }),
  ),
);
