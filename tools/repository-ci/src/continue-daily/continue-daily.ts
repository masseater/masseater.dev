import { post } from "@r_masseater/node-repo/github-workflow";
import { Config, Effect } from "effect";

/** @hime5 repository-ci.continue-daily.workflow */
const WORKFLOW = "daily.yml";

/** @hime5 repository-ci.continue-daily.ref */
const REF = "main";

/**
 * @hime5 repository-ci.continue-daily.continue-daily
 * @internal
 */
export const continueDaily = Effect.gen(function* continueDaily() {
  const only = yield* Config.String("KEY");
  yield* post({
    path: `actions/workflows/${WORKFLOW}/dispatches`,
    body: { ref: REF, inputs: { only } },
  });
});
