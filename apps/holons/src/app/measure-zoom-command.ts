import { runMain } from "@r_masseater/node-repo/node-main";
import {
  Array as Arr,
  Console,
  DateTime,
  Effect,
  FileSystem,
  Path,
  Schema,
  String as Str,
  pipe,
} from "effect";
import { Argument, Command, Flag } from "effect/cli";

import {
  POINTER,
  SCALES,
  SEQUENCES,
  VIEWPORT,
  measureAll,
  tableOf,
} from "#/features/measure-zoom/index.ts";

/** @hime5 holons.measure-zoom-command.runs */
const RUNS = 5;

/** @hime5 holons.measure-zoom-command.report-directory */
const REPORT_DIRECTORY = "report/zoom";

/** @hime5 holons.measure-zoom-command.report */
const REPORT = "zoom.json";

const encodeJson = Schema.encodeUnknownEffect(Schema.fromJsonString(Schema.Unknown));

const writeReport = Effect.fn("holons.zoom.report")(function* writeReport(
  reportDirectory: string,
  report: Readonly<Record<string, unknown>>,
) {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  yield* fileSystem.makeDirectory(reportDirectory, { recursive: true });
  const now = yield* DateTime.now;
  const json = yield* encodeJson({ measuredAt: DateTime.formatIso(now), ...report });
  yield* fileSystem.writeFileString(path.join(reportDirectory, REPORT), json);
});

/** @hime5 holons.measure-zoom-command.command */
const command = Command.make(
  "measure-zoom",
  {
    url: Argument.String("url").pipe(Argument.withDescription("The holons page to zoom")),
    chromeFlags: Flag.String("chrome-flags").pipe(
      Flag.withDefault(""),
      Flag.withDescription("Space-separated flags passed to Chrome"),
    ),
  },
  ({ url, chromeFlags }) =>
    Effect.gen(function* measure() {
      const flags = pipe(chromeFlags, Str.split(" "), Arr.filter(Boolean));
      const { results, rows } = yield* measureAll({ url, chromeFlags: flags, runs: RUNS });
      yield* writeReport(REPORT_DIRECTORY, {
        url,
        viewport: VIEWPORT,
        pointer: POINTER,
        runs: RUNS,
        scales: SCALES,
        sequences: SEQUENCES,
        medians: rows,
        results,
      });
      yield* Console.log(tableOf(rows));
    }),
);

export const runMeasureZoom = (): void => {
  Command.run(command, { version: "0.0.0" }).pipe(Effect.scoped, runMain("holons-measure-zoom"));
};
