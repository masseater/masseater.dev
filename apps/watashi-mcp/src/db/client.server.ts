import type { D1Database } from "@cloudflare/workers-types";
import { drizzleD1Layer, withDrizzleD1 } from "@r_masseater/plover/d1";
import type { d1Outbox } from "@r_masseater/plover/d1";
import { Context } from "effect";
import type { Effect, Layer } from "effect";

type D1Drizzle = Parameters<typeof d1Outbox>[0];

export class Database extends Context.Service<Database, D1Drizzle>()(
  "watashi-mcp/db/client.server/Database",
) {}

export const databaseOf = (binding: D1Database): Layer.Layer<Database> =>
  drizzleD1Layer(Database, binding, {});

export const withDatabase =
  (binding: D1Database) =>
  <Success, Failure, Requirements>(
    effect: Effect.Effect<Success, Failure, Requirements>,
  ): Effect.Effect<Success, Failure, Exclude<Requirements, Database>> =>
    effect.pipe(withDrizzleD1(Database, binding, {}));

export type Build<Built> = (db: D1Drizzle["db"]) => Built;
