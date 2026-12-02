import { runMain } from "@r_masseater/masseater-utils/node-main";
import { Boolean as Bool, Console, Effect } from "effect";

import { brokerIdToken, wakeProject } from "#/entities/credential/index.ts";

const wakeOnRedMain = Effect.gen(function* wakeOnRedMain() {
  const oidc = yield* brokerIdToken;
  const woken = yield* wakeProject({ path: "wake/main-red", oidc });
  yield* Console.log(
    Bool.match(woken, {
      onTrue: () => "Asked the project to fix the failed workflow",
      onFalse: () => "Asked recently: skipped",
    }),
  );
});

export const runWakeMainRed = (): void => {
  runMain("broker-wake-main-red")(wakeOnRedMain);
};
