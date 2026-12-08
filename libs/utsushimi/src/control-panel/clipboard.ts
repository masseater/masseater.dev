import { Effect, Exit, pipe } from "effect";

const copy =
  (text: string) =>
  (done: (copied: boolean) => void): void => {
    done(false);
    Effect.runFork(
      pipe(
        Effect.promise(() => navigator.clipboard.writeText(text)),
        Effect.exit,
        Effect.map((exit) => {
          done(Exit.isSuccess(exit));
          return exit;
        }),
      ),
    );
  };

/** @hime5 utsushimi.clipboard.clipboard */
export const Clipboard = { copy };
