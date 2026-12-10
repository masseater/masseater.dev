import { Array as Arr, Boolean as Bool, Option, String as Str, pipe } from "effect";

import { FindingKind, findingOf } from "#/finding/index.ts";
import type { Finding } from "#/finding/index.ts";
import type { ProcessResult } from "#/run-process.ts";

/** @hime5 monkey-test.probes.probe-name */
export type ProbeName = "help" | "version" | "unknown-flag" | "garbage" | "bad-bytes";

/** @hime5 monkey-test.probes.probe */
export type Probe = Readonly<{ name: ProbeName; args: readonly string[] }>;

/** @hime5 monkey-test.probes.bin-run */
export type BinRun = Readonly<{ target: string; probe: Probe; result: ProcessResult }>;

type Kind = Finding["kind"];

/** @hime5 monkey-test.probes.not-exited */
const NOT_EXITED = -1;

/** @hime5 monkey-test.probes.crash-strings */
const CRASH_STRINGS: readonly string[] = [
  "ERR_MODULE_NOT_FOUND",
  "ERR_UNSUPPORTED_DIR_IMPORT",
  "Cannot find module ",
  "Cannot find package ",
  "node:internal/",
  "panicked at ",
  "Segmentation fault",
];

/** @hime5 monkey-test.probes.crash-patterns */
const CRASH_PATTERNS: readonly RegExp[] = [
  /\n\s+at\s.+:\d+:\d+/u,
  /\b(?:TypeError|ReferenceError|RangeError|SyntaxError): /u,
];

/** @hime5 monkey-test.probes.startup-strings */
const STARTUP_STRINGS: readonly string[] = [
  "ERR_MODULE_NOT_FOUND",
  "ERR_PACKAGE_PATH_NOT_EXPORTED",
  "ERR_UNSUPPORTED_DIR_IMPORT",
  "ERR_REQUIRE_ESM",
  "Cannot find module ",
  "Cannot find package ",
];

/** @hime5 monkey-test.probes.syntax-error-prefix */
const SYNTAX_ERROR_PREFIX = "SyntaxError: ";

const hasAnySubstring = (needles: readonly string[], output: string): boolean =>
  pipe(
    needles,
    Arr.some((needle) => Str.includes(needle)(output)),
  );

export const hasStartupSign = (output: string): boolean =>
  hasAnySubstring(STARTUP_STRINGS, output) ||
  pipe(Arr.fromIterable(Str.linesIterator(output)), Arr.some(Str.startsWith(SYNTAX_ERROR_PREFIX)));

export const hasCrashSign = (output: string): boolean =>
  hasAnySubstring(CRASH_STRINGS, output) ||
  pipe(
    CRASH_PATTERNS,
    Arr.some((sign) => sign.test(output)),
  );

export const probesOf = (workdir: string): readonly Probe[] => [
  { name: "help", args: ["--help"] },
  { name: "version", args: ["--version"] },
  { name: "unknown-flag", args: ["--monkey-unknown-flag"] },
  { name: "garbage", args: ["%", "_", "\u{1F600}", "-", "--", "../../../nowhere"] },
  { name: "bad-bytes", args: [workdir] },
];

const judged = (result: ProcessResult): Option.Option<Kind> =>
  pipe(
    Option.liftPredicate(FindingKind.enums.cliStartup, () => hasStartupSign(result.output)),
    Option.orElse(() =>
      Option.liftPredicate(FindingKind.enums.cliCrash, () => hasCrashSign(result.output)),
    ),
  );

const detailOf = (run: BinRun): string =>
  Bool.match(Option.isNone(run.result.exit), {
    onTrue: () => `${run.probe.name} did not exit in time`,
    onFalse: () =>
      `${run.probe.name} exit=${Option.getOrElse(run.result.exit, () => NOT_EXITED)} ${run.result.output}`,
  });

export const findingOfRun = (run: BinRun): Option.Option<Finding> =>
  pipe(
    Option.liftPredicate(FindingKind.enums.cliHang, () => Option.isNone(run.result.exit)),
    Option.orElse(() => judged(run.result)),
    Option.map((kind) => findingOf({ kind, target: run.target, detail: detailOf(run) })),
  );
