import { Array as Arr, pipe } from "effect";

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
