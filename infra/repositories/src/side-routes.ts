import type { Effect } from "effect";
import { Option, pipe } from "effect";

import { accessOAuthRoute } from "#/access-oauth/index.ts";
import type { QueuedEnv } from "#/api/index.ts";
import type { GitHubAppEnv, JwksEnv } from "#/credential/index.ts";
import { atprotoRoute } from "#/issue-app-password/index.ts";
import { tailnetRoute } from "#/join-tailnet/index.ts";
import { queueRoute } from "#/land-queued-pulls/index.ts";
import { exposureRoute } from "#/report-exposure/index.ts";

import { queueMinter } from "./queue-minter.ts";

/** @hime5 repositories.side-routes.side-route-input */
export type SideRouteInput = Readonly<{ request: Request; env: QueuedEnv & GitHubAppEnv }>;

/** @hime5 repositories.side-routes.signed-route-input */
export type SignedRouteInput = Readonly<{
  request: Request;
  env: SideRouteInput["env"] & JwksEnv;
}>;

export const sideRoute = (input: SignedRouteInput): Option.Option<Effect.Effect<Response>> =>
  pipe(
    atprotoRoute(input),
    Option.orElse(() => accessOAuthRoute(input)),
    Option.orElse(() => tailnetRoute(input)),
    Option.orElse(() => exposureRoute(input)),
    Option.orElse(() => queueRoute({ ...input, minter: queueMinter(input.env) })),
  );
