import type { drizzleD1Layer } from "@r_masseater/tarnivel";
import { Context } from "effect";

type D1Drizzle = Context.Service.Shape<Parameters<typeof drizzleD1Layer<never>>[0]>;

export class CacheDb extends Context.Service<CacheDb, D1Drizzle>()("task-cache/cache-db/CacheDb") {}
