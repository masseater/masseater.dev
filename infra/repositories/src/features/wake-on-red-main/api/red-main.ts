import { Array as Arr, Effect, Option } from "effect";
import type { Schema } from "effect";

import type { Claims } from "#/entities/credential/index.ts";
import {
  RED_MAIN_GRANT_KEYS,
  Rejected,
  grantKeys,
  postRoute,
  verify,
} from "#/entities/credential/index.ts";
import { kindOf, wake } from "#/features/wake-on-red-main/model/red-main.ts";
import type { Kind } from "#/features/wake-on-red-main/model/red-main.ts";
import type { QueuedEnv } from "#/shared/api/index.ts";

const PATH = "/wake/main-red";

export type RedMainRoute = Readonly<{ request: Request; env: QueuedEnv }>;

type Authorized = Readonly<{ claims: typeof Claims.Type; kind: Option.Option<Kind> }>;

const isGrantedRepository = (claims: typeof Claims.Type): boolean =>
  Arr.some(grantKeys(claims), (key) => Arr.contains(RED_MAIN_GRANT_KEYS, key));

const authorized = (request: Request): Effect.Effect<Authorized, Rejected | Schema.SchemaError> =>
  verify(request).pipe(
    Effect.filterOrFail(isGrantedRepository, (claims) =>
      Rejected.make({ reason: `no red-main grant for ${claims.workflow_ref}` }),
    ),
    Effect.map((claims) => ({ claims, kind: kindOf(claims) })),
  );

export const redMainRoute = ({
  request,
  env,
}: RedMainRoute): Option.Option<Effect.Effect<Response>> =>
  postRoute({
    request,
    path: PATH,
    name: "red_main",
    handle: () =>
      authorized(request).pipe(
        Effect.flatMap(({ claims, kind }) =>
          Option.match(kind, {
            onNone: () => Effect.succeed(Response.json({ woken: false })),
            onSome: (found) => wake({ env, claims, kind: found }),
          }),
        ),
      ),
  });
