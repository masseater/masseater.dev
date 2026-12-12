import type { D1Database } from "@cloudflare/workers-types";
import type { D1Drizzle } from "@masseater.dev/plover/d1";
import { desc, eq } from "drizzle-orm";
import type { EffectDrizzleQueryError } from "drizzle-orm/effect-core";
import { Array as Arr, Context, Effect, Option } from "effect";

import { sessions } from "#/session/sessions.table.ts";
import { StoreFailed } from "#/session/store-failed.ts";

export type StoredSession = typeof sessions.$inferInsert;

export class SessionsDb extends Context.Service<SessionsDb, D1Drizzle>()(
  "kikite/session/session-store/SessionsDb",
) {}

export type SessionsBinding = D1Database;

const failed = ({ message }: EffectDrizzleQueryError): StoreFailed => StoreFailed.make({ message });

const queried = Effect.fn("kikite.sessionsQuery")(function* queried<Found>(
  query: (db: D1Drizzle["db"]) => Effect.Effect<Found, EffectDrizzleQueryError>,
) {
  const { db } = yield* SessionsDb;
  return yield* query(db).pipe(Effect.mapError(failed));
});

/** @hime5 kikite.session-store.list-sessions */
export const listSessions = queried((db) =>
  db
    .select({
      id: sessions.id,
      startedAt: sessions.startedAt,
      updatedAt: sessions.updatedAt,
      theme: sessions.theme,
      entries: sessions.entries,
    })
    .from(sessions)
    .orderBy(desc(sessions.startedAt)),
);

/** @hime5 kikite.session-store.memory-sessions */
const MEMORY_SESSIONS = 20;

/** @hime5 kikite.session-store.all-records */
export const allRecords = queried((db) =>
  db
    .select({ id: sessions.id, record: sessions.record })
    .from(sessions)
    .orderBy(desc(sessions.startedAt)),
);

/** @hime5 kikite.session-store.recent-records */
export const recentRecords = queried((db) =>
  db
    .select({ record: sessions.record })
    .from(sessions)
    .orderBy(desc(sessions.startedAt))
    .limit(MEMORY_SESSIONS),
).pipe(Effect.map(Arr.map(({ record }) => record)));

export const readSession = (
  id: string,
): Effect.Effect<Option.Option<string>, StoreFailed, SessionsDb> =>
  queried((db) =>
    db.select({ record: sessions.record }).from(sessions).where(eq(sessions.id, id)),
  ).pipe(Effect.map((rows) => Option.map(Arr.head(rows), ({ record }) => record)));

export const storeSession = (
  session: StoredSession,
): Effect.Effect<void, StoreFailed, SessionsDb> =>
  queried((db) =>
    db
      .insert(sessions)
      .values(session)
      .onConflictDoUpdate({
        target: sessions.id,
        set: {
          updatedAt: session.updatedAt,
          theme: session.theme,
          entries: session.entries,
          record: session.record,
        },
      }),
  ).pipe(Effect.asVoid);
