import { drizzle } from "drizzle-orm/d1";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import { Context } from "effect";

export class Database extends Context.Service<Database, DrizzleD1Database>()(
  "watashi-mcp/shared/db/client.server/Database",
) {}

export const databaseOf = (binding: D1Database): DrizzleD1Database => drizzle(binding);

export type Build<Built> = (db: DrizzleD1Database) => Built;
