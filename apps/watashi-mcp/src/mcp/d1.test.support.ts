import { makeD1 } from "@masseater.dev/d1-test";
import { Effect } from "effect";

import { withDatabase } from "#/db/index.server.ts";
import type { Database } from "#/db/index.server.ts";
import { Embedder } from "#/trait/index.server.ts";

/** @hime5 watashi-mcp.d1.test.support.test-d1 */
const testD1 = makeD1({
  migrations: new URL("../../drizzle/", import.meta.url).href,
  tables: [
    "life_record",
    "memory",
    "revision",
    "owner_trait",
    "owner_trait_evidence",
    "trait_cursor",
  ],
});

export const { resetDatabase } = testD1;

const unusedEmbedder = (): Promise<never> => Promise.reject(new Error("these tests do not embed"));

export const provided = <Success, Failure, Services>(
  effect: Effect.Effect<Success, Failure, Services>,
): Effect.Effect<Success, Failure, Exclude<Exclude<Services, Database>, Embedder>> =>
  testD1.database.pipe(
    Effect.flatMap((database) =>
      effect.pipe(withDatabase(database), Effect.provideService(Embedder, unusedEmbedder)),
    ),
  );

export const sql = (statement: string): Effect.Effect<unknown> =>
  testD1.database.pipe(
    Effect.flatMap((database) => Effect.promise(() => database.prepare(statement).run())),
  );

/** @hime5 watashi-mcp.d1.test.support.sample-book */
export const SAMPLE_BOOK = {
  record: "media_item",
  source: "said",
  mediaType: "book",
  title: "三体",
} as const;
