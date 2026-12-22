import type { d1Outbox } from "@r_masseater/plover/d1";
import { Context } from "effect";

type D1Drizzle = Parameters<typeof d1Outbox>[0];

export class CacheDb extends Context.Service<CacheDb, D1Drizzle>()("task-cache/cache-db/CacheDb") {}
