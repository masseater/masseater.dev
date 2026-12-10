import type { Remote } from "comlink";
import { Array as Arr, Effect, Ref, pipe } from "effect";

import { playground } from "#/config/index.ts";

import type { CheckerWorker } from "./checker-runner.ts";
import type { Checked } from "./editors.ts";
import { Output } from "./output.ts";
import type { Entry, Line, Report } from "./output.ts";
import { runScript } from "./runner.ts";

/** @hime5 rpp-kit-demo.execution.fork */
export type Fork = (effect: Effect.Effect<void>) => unknown;

/**
 * @hime5 rpp-kit-demo.execution.execution
 * @stability experimental
 */
export type Execution = Readonly<{
  worker: Remote<CheckerWorker>;
  song: Ref.Ref<string>;
  report: Report;
  fork: Fork;
}>;

/** @hime5 rpp-kit-demo.execution.column-base */
const COLUMN_BASE = 1;

const typeLines = ({ doc, lints }: Checked): readonly Line[] =>
  pipe(
    lints,
    Arr.map(({ from, message }): Line => {
      const line = doc.lineAt(from);
      return {
        kind: "type",
        text: `${playground.panes.main}:${line.number}:${from - line.from + COLUMN_BASE} ${message}`,
      };
    }),
  );

const entriesOf = (lines: readonly Line[]): readonly Entry[] =>
  pipe(
    lines,
    Arr.map((line, id): Entry => ({ id, kind: line.kind, text: line.text })),
  );

const execute = ({ worker, song, report }: Execution, checked: Checked): Effect.Effect<void> =>
  Effect.gen(function* executeMain() {
    const code = yield* Effect.promise(() => worker.transpile(checked.doc.toString()));
    const lines = yield* runScript({ code, song: yield* Ref.get(song) });
    const entries = entriesOf([...typeLines(checked), ...lines]);
    report(Output.Ran({ entries }));
  });

/** @stability experimental */
export const executor =
  (execution: Execution) =>
  (checked: Checked): void => {
    execution.fork(execute(execution, checked));
  };
