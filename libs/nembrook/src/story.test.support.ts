import { Array as Arr, pipe } from "effect";

/** @hime5 nembrook.story.pending-command */
export interface PendingCommand {
  readonly command: { readonly args: unknown };
}

export const requested = ({
  pending,
}: {
  readonly pending: readonly PendingCommand[];
}): readonly unknown[] =>
  pipe(
    pending,
    Arr.map(({ command }) => command.args),
  );
