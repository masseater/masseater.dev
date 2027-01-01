import { DurableObject } from "cloudflare:workers";
import { Clock, Effect, Option } from "effect";

import { machineOf, readWindows, runClaude } from "#/measure-claude-usage/index.ts";
import { readUsageToken, recordUsage, runSending } from "#/run-claude-routine/index.ts";

import { deskOf } from "./claude-desk.ts";
import type { ClaudeDeskEnv, ClaudeMeterRpc } from "./claude-desk.ts";

/** @hime5 repositories.claude-meter.account-key */
const ACCOUNT_KEY = "account";

/** @hime5 repositories.claude-meter.measured */
type Measured = Readonly<{ env: ClaudeDeskEnv; container: Container; account: string }>;

const measured = Effect.fn(function* measured({ env, container, account }: Measured) {
  const token = yield* readUsageToken(env, account);
  if (Option.isNone(token)) {
    yield* Effect.logWarning("claude_usage.no_token");
    return;
  }
  const output = yield* runClaude(machineOf(container), token.value);
  const windows = readWindows(output);
  yield* Effect.logInfo("claude_usage.read").pipe(
    Effect.annotateLogs({
      fiveHour: Option.isSome(windows.fiveHour),
      sevenDay: Option.isSome(windows.sevenDay),
    }),
  );
  yield* recordUsage(deskOf(env), { account, windows });
});

export class ClaudeMeter extends DurableObject<ClaudeDeskEnv> implements ClaudeMeterRpc {
  public measure(account: string): Promise<void> {
    const { storage } = this.ctx;
    return runSending(
      Effect.gen(function* schedule() {
        const now = yield* Clock.currentTimeMillis;
        yield* Effect.promise(() => storage.put(ACCOUNT_KEY, account));
        yield* Effect.promise(() => storage.setAlarm(now));
      }),
    );
  }

  public override alarm(): Promise<void> {
    const { container, storage } = this.ctx;
    const { env } = this;
    return runSending(
      Effect.gen(function* measureOnce() {
        const account = yield* Effect.promise(() => storage.get<string>(ACCOUNT_KEY));
        const ready = Option.all({
          container: Option.fromNullishOr(container),
          account: Option.fromNullishOr(account),
        });
        if (Option.isNone(ready)) {
          yield* Effect.logError("claude_usage.not_ready");
          return;
        }
        yield* measured({ env, ...ready.value }).pipe(
          Effect.annotateLogs({ account: ready.value.account }),
        );
      }).pipe(Effect.catchCause((cause) => Effect.logError("claude_usage.failed", cause))),
    );
  }
}
