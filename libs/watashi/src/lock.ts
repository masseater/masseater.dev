import { sqliteStore } from "@r_masseater/node-repo/sqlite-store";
import { Context, Effect, Layer, Path, String as Str } from "effect";
import type { Scope } from "effect";
import { SqlClient } from "effect/sql";

const safe = Str.replaceAll(/[^\w.-]/gu, "_");

/** @internal */
export const lock = (
  held: Readonly<{ home: string; name: string }>,
): Effect.Effect<boolean, never, Path.Path | Scope.Scope> =>
  Effect.gen(function* acquire() {
    const path = yield* Path.Path;
    const file = path.join(held.home, "locks", `${safe(held.name)}.db`);
    const services = yield* Layer.build(sqliteStore({ file }));
    const sql = Context.get(services, SqlClient.SqlClient);
    return yield* Effect.acquireRelease(
      sql`BEGIN IMMEDIATE`.pipe(
        Effect.as(true),
        Effect.orElseSucceed(() => false),
      ),
      (claimed) => sql`ROLLBACK`.pipe(Effect.ignore, Effect.when(Effect.succeed(claimed))),
    );
  }).pipe(Effect.orElseSucceed(() => false));
