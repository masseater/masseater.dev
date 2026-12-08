import { makeD1 } from "@masseater.dev/d1-test";
import { Array as Arr, Effect, MutableRef } from "effect";

import type { FrontDoorBindings } from "./front-door.ts";

/** @hime5 kikite.interviewer.test.support.test-d1 */
const testD1 = makeD1({
  migrations: new URL("../../migrations/", import.meta.url).href,
  tables: ["sessions"],
});

export const { resetDatabase } = testD1;

/** @hime5 kikite.interviewer.test.support.reached */
export const reached = MutableRef.make<readonly string[]>([]);

/** @hime5 kikite.interviewer.test.support.interviewer */
const interviewer = {
  fetch: (request: Request): Promise<Response> => {
    MutableRef.update(reached, Arr.append(new URL(request.url).pathname));
    return Promise.resolve(Response.json({ leads: [] }));
  },
};

/** @hime5 kikite.interviewer.test.support.bindings */
export const bindings: Effect.Effect<FrontDoorBindings> = testD1.database.pipe(
  Effect.map((sessions) => ({
    SESSIONS: sessions,
    INTERVIEWER: { getByName: (): typeof interviewer => interviewer },
  })),
);
