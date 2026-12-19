import { Array as Arr, Effect, Option, Record as Rec, Schema, pipe } from "effect";

import type { QueuedEnv } from "#/api/index.ts";
import type { Claims, JwksEnv, VerifyError } from "#/credential/index.ts";
import { EXPOSURE_GRANT_KEY, Rejected, answeredAs, grantKeys, verify } from "#/credential/index.ts";
import { LedgerJson, ReportJson, notify, remember } from "#/report-exposure/exposure-ledger.ts";

/** @hime5 repositories.exposure.ledger-path */
const LEDGER_PATH = "/exposure/ledger";

/** @hime5 repositories.exposure.report-path */
const REPORT_PATH = "/exposure/report";

/** @hime5 repositories.exposure.exposure-route */
export type ExposureRoute = Readonly<{ request: Request; env: QueuedEnv & JwksEnv }>;

const authorized = (route: ExposureRoute): Effect.Effect<typeof Claims.Type, VerifyError> =>
  verify(route).pipe(
    Effect.filterOrFail(
      (claims) => Arr.contains(grantKeys(claims), EXPOSURE_GRANT_KEY),
      (claims) => Rejected.make({ reason: `no exposure grant for ${claims.repository}` }),
    ),
  );

const body = <Codec extends Schema.Codec<unknown, string>>(
  request: Request,
  codec: Codec,
): Effect.Effect<Codec["Type"], Schema.SchemaError> =>
  Effect.promise(() => request.text()).pipe(Effect.flatMap(Schema.decodeEffect(codec)));

/** @hime5 repositories.exposure.handlers */
const handlers: Readonly<
  Record<
    string,
    (
      route: ExposureRoute,
      claims: typeof Claims.Type,
    ) => Effect.Effect<Response, Schema.SchemaError>
  >
> = {
  [LEDGER_PATH]: ({ request, env }) =>
    body(request, LedgerJson).pipe(
      Effect.flatMap(({ entries }) => remember({ env, observed: entries })),
    ),
  [REPORT_PATH]: ({ request, env }, claims) =>
    body(request, ReportJson).pipe(Effect.flatMap((report) => notify({ env, claims, report }))),
};

export const exposureRoute = (route: ExposureRoute): Option.Option<Effect.Effect<Response>> =>
  pipe(
    Option.liftPredicate(route.request, (request) => request.method === "POST"),
    Option.flatMap((request) => Rec.get(handlers, new URL(request.url).pathname)),
    Option.map((handler) =>
      authorized(route).pipe(
        Effect.flatMap((claims) => handler(route, claims)),
        answeredAs("exposure"),
      ),
    ),
  );
