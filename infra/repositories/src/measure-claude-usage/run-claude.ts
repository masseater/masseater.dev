import { Duration, Effect, Schema } from "effect";

/** @hime5 repositories.run-claude.limit */
const LIMIT = Duration.fromInputUnsafe("5 minutes");

/** @hime5 repositories.run-claude.alive */
const ALIVE = ["sleep", "600"] as const;

/** @hime5 repositories.run-claude.command */
const COMMAND = [
  "npx",
  "--yes",
  "@anthropic-ai/claude-code@stable",
  "--print",
  "Reply OK",
  "--model",
  "haiku",
  "--safe-mode",
  "--tools",
  "",
  "--system-prompt",
  "Reply OK",
  "--no-session-persistence",
  "--output-format",
  "stream-json",
  "--verbose",
] as const;

/** @hime5 repositories.run-claude.decoder */
const decoder = new TextDecoder();

/** @hime5 repositories.run-claude.claude-process */
type ClaudeProcess = Readonly<{
  output: () => Promise<Readonly<{ exitCode: number; stdout: ArrayBuffer }>>;
}>;

/** @hime5 repositories.run-claude.machine */
export type Machine = Readonly<{
  running: boolean;
  start: (options: ContainerStartupOptions) => void;
  exec: (command: readonly string[], options: ContainerExecOptions) => Promise<ClaudeProcess>;
  destroy: () => Promise<void>;
}>;

/** @internal */
export const machineOf = (container: Container): Machine => ({
  running: container.running,
  start: (options): void => {
    container.start(options);
  },
  exec: (command, options) => container.exec([...command], options),
  destroy: () => container.destroy(),
});

const taggedError = Schema.TaggedError;

class ContainerFailed extends taggedError<ContainerFailed, { readonly brand: unique symbol }>()(
  "ContainerFailed",
  { reason: Schema.String },
) {}

const failed = (cause: unknown): ContainerFailed => ContainerFailed.make({ reason: String(cause) });

const started = (container: Machine): Effect.Effect<Machine, ContainerFailed> =>
  Effect.try({
    try: () => {
      if (!container.running) {
        container.start({ entrypoint: [...ALIVE], instance: "standard-1", enableInternet: true });
      }
      return container;
    },
    catch: failed,
  });

const stop = (container: Machine): Effect.Effect<void> =>
  Effect.tryPromise({ try: () => container.destroy(), catch: failed }).pipe(
    Effect.catchCause((cause) => Effect.logWarning("claude_usage.stop_failed", cause)),
  );

const exec = Effect.fn(function* exec(container: Machine, token: string) {
  const claude = yield* Effect.tryPromise({
    try: () => container.exec(COMMAND, { env: { CLAUDE_CODE_OAUTH_TOKEN: token } }),
    catch: failed,
  });
  const { exitCode, stdout } = yield* Effect.tryPromise({
    try: () => claude.output(),
    catch: failed,
  });
  yield* Effect.logInfo("claude_usage.ran").pipe(Effect.annotateLogs({ exitCode }));
  return decoder.decode(stdout);
});

/** @internal */
export const runClaude = (
  container: Machine,
  token: string,
): Effect.Effect<string, ContainerFailed> =>
  Effect.acquireUseRelease(
    started(container),
    (running) =>
      exec(running, token).pipe(
        Effect.timeoutOrElse({
          duration: LIMIT,
          orElse: () => Effect.fail(failed("timed out")),
        }),
      ),
    stop,
  );
