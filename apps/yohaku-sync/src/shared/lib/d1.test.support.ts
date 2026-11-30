import { makeD1 } from "@masseater.dev/d1-test";

export const { database, resetDatabase } = makeD1({
  migrations: new URL("../../../migrations/", import.meta.url).href,
  tables: ["documents"],
});
