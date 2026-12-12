import type { D1Drizzle } from "@masseater.dev/plover/d1";
import { Context } from "effect";

export class CacheDb extends Context.Service<CacheDb, D1Drizzle>()("task-cache/cache-db/CacheDb") {}
