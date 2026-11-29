import { Effect, Option } from "effect";

import { whileLeased } from "#/entities/landing-lease/index.ts";
import type { GitHubRequestFailed } from "#/features/land-queued-pulls/model/gateway.ts";
import { land } from "#/features/land-queued-pulls/model/land.ts";
import type { Outcome } from "#/features/land-queued-pulls/model/progress.ts";
import type { AppStoreEnv } from "#/shared/api/index.ts";

import { requiredChecks, redVerify } from "./default-branch.ts";
import { gatewayFor } from "./gateway.ts";
import { clientOf } from "./scope.ts";
import type { Scope, Target } from "./scope.ts";

export type Landing = Readonly<{ token: string; target: Target; env: AppStoreEnv }>;

const NOTHING: Outcome = { landed: [], waitUntil: Option.none() };

const landIn = (scope: Scope): Effect.Effect<Outcome, GitHubRequestFailed> =>
  Effect.gen(function* landTarget() {
    const required = yield* requiredChecks(scope);
    const red = yield* redVerify(scope);
    yield* Effect.when(
      Effect.logWarning("queue.main_red").pipe(Effect.annotateLogs({ repo: scope.repo })),
      Effect.succeed(Option.isSome(red)),
    );
    return yield* land({
      gateway: gatewayFor({ scope, required }),
      context: { defaultBranch: scope.defaultBranch, redMain: Option.isSome(red), required },
    });
  });

const alreadyLanding = (target: Target): Effect.Effect<Outcome> =>
  Effect.logInfo("queue.land_busy").pipe(
    Effect.annotateLogs({ repo: target.repo }),
    Effect.as(NOTHING),
  );

export const landRepository = ({ token, target, env }: Landing): Effect.Effect<Outcome> =>
  whileLeased(
    { env, repositoryId: target.id },
    landIn({ client: clientOf(token), repo: target.repo, defaultBranch: target.defaultBranch }),
  ).pipe(
    Effect.flatMap(
      Option.match({
        onNone: () => alreadyLanding(target),
        onSome: (outcome) => Effect.succeed(outcome),
      }),
    ),
    Effect.withSpan("queue.land", { attributes: { repo: target.repo } }),
    Effect.catchCause((cause) =>
      Effect.logError("queue.land_failed", cause).pipe(Effect.as(NOTHING)),
    ),
  );
