import type { Effect } from "effect";
import { Option, pipe } from "effect";

import type { GitHubAppEnv } from "#/entities/credential/index.ts";
import { accessOAuthRoute } from "#/features/access-oauth/index.ts";
import { atprotoRoute } from "#/features/issue-app-password/index.ts";
import { tailnetRoute } from "#/features/join-tailnet/index.ts";
import { queueRoute } from "#/features/land-queued-pulls/index.ts";
import { exposureRoute } from "#/features/report-exposure/index.ts";
import { redMainRoute } from "#/features/wake-on-red-main/index.ts";
import type { QueuedEnv } from "#/shared/api/index.ts";

import { queueMinter } from "./queue-minter.ts";

export type SideRouteInput = Readonly<{ request: Request; env: QueuedEnv & GitHubAppEnv }>;

export const sideRoute = (input: SideRouteInput): Option.Option<Effect.Effect<Response>> =>
  pipe(
    atprotoRoute(input),
    Option.orElse(() => accessOAuthRoute(input)),
    Option.orElse(() => tailnetRoute(input)),
    Option.orElse(() => exposureRoute(input)),
    Option.orElse(() => redMainRoute(input)),
    Option.orElse(() => queueRoute({ ...input, minter: queueMinter(input.env) })),
  );
