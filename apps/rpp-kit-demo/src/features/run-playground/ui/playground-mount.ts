import { Mount } from "@effect/ui";
import { Effect, Option, Queue, Stream } from "effect";
import type { Cause } from "effect";

import type { OutputValue } from "#/features/run-playground/model/output.ts";
import type { Panes } from "#/features/run-playground/model/playground.ts";

/** @stability experimental */
export type PaneName = keyof Panes;

const paneOf = (container: HTMLElement, pane: PaneName): Option.Option<HTMLElement> =>
  Option.fromNullishOr(container.querySelector<HTMLElement>(`[data-pane="${pane}"]`));

const panesOf = (container: HTMLElement): Option.Option<Panes> =>
  Option.all({
    rpp: paneOf(container, "rpp"),
    generated: paneOf(container, "generated"),
    main: paneOf(container, "main"),
  });

const started = (panes: Panes, queue: Queue.Queue<OutputValue, Cause.Done>): Effect.Effect<void> =>
  Effect.promise(() => import("#/features/run-playground/model/playground.ts")).pipe(
    Effect.flatMap(({ runPlayground }) =>
      Effect.scoped(
        runPlayground({
          panes,
          report: (output) => {
            Queue.offerUnsafe(queue, output);
          },
        }),
      ),
    ),
  );

/** @stability experimental */
export const PlaygroundMount = Mount.makeStream("Playground", {}, (container: HTMLElement) =>
  Stream.callback<OutputValue>((queue) =>
    Option.match(panesOf(container), {
      onNone: () => Effect.void,
      onSome: (panes) => Effect.forkScoped(started(panes, queue)),
    }),
  ),
);
