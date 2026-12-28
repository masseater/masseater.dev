import type { Effect } from "effect";
import { Option, pipe } from "effect";

import { accessOAuthRoute } from "#/access-oauth/index.ts";
import type { QueuedEnv } from "#/api/index.ts";
import type { GitHubAppEnv } from "#/credential/index.ts";
import { atprotoRoute } from "#/issue-app-password/index.ts";
import { tailnetRoute } from "#/join-tailnet/index.ts";
import { queueRoute } from "#/land-queued-pulls/index.ts";
import { exposureRoute } from "#/report-exposure/index.ts";
import { wakeRoute } from "#/run-claude-routine/index.ts";
import type { WakeEnv } from "#/run-claude-routine/index.ts";

import { queueMinter } from "./queue-minter.ts";

/** @hime5 repositories.side-routes.side-route-input */
export type SideRouteInput = Readonly<{
  request: Request;
  env: QueuedEnv & GitHubAppEnv & WakeEnv;
}>;

export const sideRoute = (input: SideRouteInput): Option.Option<Effect.Effect<Response>> =>
  pipe(
    atprotoRoute(input),
    Option.orElse(() => accessOAuthRoute(input)),
    Option.orElse(() => tailnetRoute(input)),
    Option.orElse(() => exposureRoute(input)),
    Option.orElse(() => wakeRoute(input)),
    Option.orElse(() => queueRoute({ ...input, minter: queueMinter(input.env) })),
  );
