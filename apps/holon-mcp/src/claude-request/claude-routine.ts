import { failedAt } from "@masseater.dev/mcp-tool-call";
import type { UpstreamFailed } from "@masseater.dev/mcp-tool-call";
import type { ClaudeRoutine } from "@masseater.dev/repositories/credential-broker";
import { Boolean as Bool, Clock, Context, Duration, Effect, Option } from "effect";

import { dueProjects, isDue, markWoken } from "./claude-requests.ts";
import type { RequestsDb } from "./claude-requests.ts";

/** @hime5 holon-mcp.claude-routine.routine */
export type Routine = Readonly<{ triggerId: string; token: string; project?: string }>;

/** @hime5 holon-mcp.claude-routine.woken */
export type Woken = Awaited<ReturnType<ClaudeRoutine["fire"]>> | "waiting";

/** @hime5 holon-mcp.claude-routine.rewake-minutes */
const REWAKE_MINUTES = 60;

/** @hime5 holon-mcp.claude-routine.rewake */
const REWAKE = Duration.toMillis(Duration.minutes(REWAKE_MINUTES));

/** @hime5 holon-mcp.claude-routine.rewake-before */
const rewakeBefore: Effect.Effect<number> = Clock.currentTimeMillis.pipe(
  Effect.map((now) => now - REWAKE),
);

/** @hime5 holon-mcp.claude-routine.routine-broker */
export type RoutineBroker = Readonly<{
  fire: (project?: string) => Promise<Woken>;
  register: (routine: Routine) => Promise<boolean>;
  unregister: (project?: string) => Promise<boolean>;
}>;

const brokerFailed = failedAt("credential broker");

export class RoutineService extends Context.Service<RoutineService, RoutineBroker>()(
  "holon-mcp/claude-request/claude-routine/RoutineService",
) {}

const fired = Effect.fn("fired")(function* fired(project: Option.Option<string>) {
  const broker = yield* RoutineService;
  return yield* Effect.tryPromise({
    try: () => broker.fire(Option.getOrUndefined(project)),
    catch: brokerFailed,
  });
});

export const wakeProject = (
  project: Option.Option<string>,
): Effect.Effect<Woken, never, RequestsDb | RoutineService> =>
  fired(project).pipe(
    Effect.tap((woke) => project.pipe(markWoken, Effect.when(Effect.succeed(woke === "fired")))),
    Effect.catchCause((cause) =>
      Effect.logWarning("claude_routine.wake_failed", cause).pipe(
        Effect.annotateLogs({ project: Option.getOrElse(project, () => "") }),
        Effect.as<Woken>("rejected"),
      ),
    ),
  );

export const wakeIfDue = (
  project: Option.Option<string>,
): Effect.Effect<Woken, UpstreamFailed, RequestsDb | RoutineService> =>
  rewakeBefore.pipe(
    Effect.flatMap((before) => isDue({ project, rewakeBefore: before })),
    Effect.flatMap((due) =>
      Bool.match(due, {
        onTrue: () => wakeProject(project),
        onFalse: () => Effect.succeed<Woken>("waiting"),
      }),
    ),
  );

/** @hime5 holon-mcp.claude-routine.projects-due */
export const projectsDue: Effect.Effect<
  readonly Option.Option<string>[],
  UpstreamFailed,
  RequestsDb
> = rewakeBefore.pipe(Effect.flatMap(dueProjects));

export const registerRoutine = Effect.fn("registerRoutine")(function* registerRoutine(
  routine: Routine,
) {
  const broker = yield* RoutineService;
  const registered = yield* Effect.tryPromise({
    try: () => broker.register(routine),
    catch: brokerFailed,
  });
  return { registered };
});

export const unregisterRoutine = Effect.fn("unregisterRoutine")(function* unregisterRoutine(
  project: Option.Option<string>,
) {
  const broker = yield* RoutineService;
  const removed = yield* Effect.tryPromise({
    try: () => broker.unregister(Option.getOrUndefined(project)),
    catch: brokerFailed,
  });
  return { removed };
});
