import { Array as Arr, Effect, Option, pipe } from "effect";
import type { Schema } from "effect";

import type { Claims } from "#/entities/credential/index.ts";
import {
  RED_MAIN_GRANT_KEYS,
  Rejected,
  answeredAs,
  grantKeys,
  verify,
} from "#/entities/credential/index.ts";
import { kindOf, wake } from "#/features/wake-on-red-main/model/red-main.ts";
import type { Kind } from "#/features/wake-on-red-main/model/red-main.ts";
import type { QueuedEnv } from "#/shared/api/index.ts";

const PATH = "/wake/main-red";

export type RedMainRoute = Readonly<{ request: Request; env: QueuedEnv }>;

type Authorized = Readonly<{ claims: typeof Claims.Type; kind: Kind }>;

const authorized = (request: Request): Effect.Effect<Authorized, Rejected | Schema.SchemaError> =>
  verify(request).pipe(
    Effect.flatMap((claims) =>
      pipe(
        kindOf(claims),
        Option.filter(() =>
          Arr.some(grantKeys(claims), (key) => Arr.contains(RED_MAIN_GRANT_KEYS, key)),
        ),
        Option.match({
          onNone: () =>
            Effect.fail(Rejected.make({ reason: `no red-main grant for ${claims.workflow_ref}` })),
          onSome: (kind) => Effect.succeed({ claims, kind }),
        }),
      ),
    ),
  );

export const redMainRoute = ({
  request,
  env,
}: RedMainRoute): Option.Option<Effect.Effect<Response>> =>
  pipe(
    Option.liftPredicate(
      request,
      (candidate) => candidate.method === "POST" && new URL(candidate.url).pathname === PATH,
    ),
    Option.map(() =>
      authorized(request).pipe(
        Effect.flatMap(({ claims, kind }) => wake({ env, claims, kind })),
        answeredAs("red_main"),
      ),
    ),
  );
