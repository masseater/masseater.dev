import { post } from "@r_masseater/masseater-utils/github-workflow";
import { Config, Effect } from "effect";

const WORKFLOW = "daily.yml";
const REF = "main";

/** @internal */
export const continueDaily = Effect.gen(function* continueDaily() {
  const only = yield* Config.String("KEY");
  yield* post({
    path: `actions/workflows/${WORKFLOW}/dispatches`,
    body: { ref: REF, inputs: { only } },
  });
});
