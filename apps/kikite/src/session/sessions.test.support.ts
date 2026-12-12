import { makeD1 } from "@masseater.dev/d1-test";
import { withDrizzleD1 } from "@masseater.dev/plover/d1";
import { Effect } from "effect";

import { SessionsDb } from "./session-store.ts";

/** @hime5 kikite.sessions.test.support.test-d1 */
const testD1 = makeD1({
  migrations: new URL("../../migrations/", import.meta.url).href,
  tables: ["sessions"],
});

export const { resetDatabase } = testD1;

export const withSessions = <Success, Failure>(
  effect: Effect.Effect<Success, Failure, SessionsDb>,
): Effect.Effect<Success, Failure> =>
  testD1.database.pipe(
    Effect.flatMap((database) => effect.pipe(withDrizzleD1(SessionsDb, database, {}))),
  );
