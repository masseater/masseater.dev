import type { D1Drizzle } from "@r_masseater/plover/d1";
import { Context } from "effect";

export class CacheDb extends Context.Service<CacheDb, D1Drizzle>()("task-cache/cache-db/CacheDb") {}
