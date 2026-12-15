import {
  Array as Arr,
  Duration,
  Effect,
  Option,
  Path,
  Result,
  Schema,
  String as Str,
  pipe,
} from "effect";

import { FindingKind, findingOf, installFailureOf } from "#/finding/index.ts";
import type { Finding } from "#/finding/index.ts";
import { AUDIT_MARKER, AccessSchema } from "#/probe-published-cli/permission-audit.ts";
import type { Access } from "#/probe-published-cli/permission-audit.ts";
import { findingOfRun, probesOf } from "#/probe-published-cli/probes.ts";
import { writeInvalidUtf8Inputs } from "#/probe-published-cli/write-bad-inputs.ts";
import { installPublished } from "#/published-package/index.ts";
import type { PublishedBin } from "#/published-package/index.ts";
import { runProcess } from "#/run-process.ts";
import type { ProcessResult } from "#/run-process.ts";

/** @hime5 monkey-test.probe-package.probe-minutes */
const PROBE_MINUTES = 2;

/** @hime5 monkey-test.probe-package.workplace */
type Workplace = Readonly<{
  published: PublishedBin;
  directory: string;
  inputs: string;
  env: Readonly<Record<string, string>>;
}>;

/** @hime5 monkey-test.probe-package.audit-module */
const AUDIT_MODULE = new URL("./permission-audit.ts", import.meta.url).href;

const decodeAccess = Schema.decodeUnknownOption(Schema.fromJsonString(AccessSchema));

const auditedEnv = (work: Workplace): Readonly<Record<string, string>> => ({
  ...work.env,
  NODE_COMPILE_CACHE: `${work.directory}/node-compile-cache`,
  NODE_OPTIONS: `--permission-audit --allow-fs-read=* --allow-fs-write=${work.directory} --import=${AUDIT_MODULE}`,
});

const sameAccess = (left: Access, right: Access): boolean =>
  left.permission === right.permission && left.resource === right.resource;

const auditedRun = (result: ProcessResult): readonly [ProcessResult, readonly Access[]] => {
  const lines = Arr.fromIterable(Str.linesIterator(result.output));
  const isAudit = Str.startsWith(AUDIT_MARKER);
  const audited = pipe(lines, Arr.filter(isAudit));
  const rest = pipe(
    lines,
    Arr.filter((line) => !isAudit(line)),
  );
  const accesses = pipe(
    audited,
    Arr.flatMap((line) => Option.toArray(decodeAccess(Str.slice(AUDIT_MARKER.length)(line)))),
    Arr.dedupeWith(sameAccess),
  );
  return [{ exit: result.exit, output: Arr.join(rest, "\n") }, accesses];
};

const permissionFinding = (
  target: string,
  probe: string,
  accesses: readonly Access[],
): Option.Option<Finding> =>
  pipe(
    Option.liftPredicate(accesses, Arr.isReadonlyArrayNonEmpty),
    Option.map((found) =>
      findingOf({
        kind: FindingKind.enums.cliPermission,
        target,
        detail: `${probe} ${pipe(
          found,
          Arr.map(({ permission, resource }) => `${permission} ${resource}`),
          Arr.join(", "),
        )}`,
      }),
    ),
  );

const targetOf = (published: PublishedBin, bin: string): string =>
  `${published.name}@${published.version} ${bin}`;

const probeBins = Effect.fn("monkey.cli.bins")(function* probeBins(work: Workplace) {
  const path = yield* Path.Path;
  const plan = pipe(
    work.published.bins,
    Arr.flatMap((bin) =>
      pipe(
        probesOf(work.inputs),
        Arr.map((probe) => ({ bin, probe })),
      ),
    ),
  );
  const runs = yield* Effect.forEach(
    plan,
    ({ bin, probe }) =>
      Effect.gen(function* probeRun() {
        const raw = yield* runProcess({
          command: path.join(work.directory, "node_modules", ".bin", bin),
          args: probe.args,
          cwd: work.directory,
          env: auditedEnv(work),
          timeout: Duration.minutes(PROBE_MINUTES),
        });
        const [result, accesses] = auditedRun(raw);
        const target = targetOf(work.published, bin);
        return {
          run: { target, probe, result },
          permission: permissionFinding(target, probe.name, accesses),
        };
      }),
    { concurrency: 1 },
  );
  return pipe(
    runs,
    Arr.flatMap(({ run, permission }) =>
      Arr.appendAll(Option.toArray(findingOfRun(run)), Option.toArray(permission)),
    ),
  );
});

const probePackage = Effect.fn("monkey.cli.package")(function* probePackage(
  published: PublishedBin,
) {
  const installed = yield* installPublished(published);
  return yield* Result.match(installed, {
    onFailure: (output) =>
      Effect.succeed([
        installFailureOf({ target: `${published.name}@${published.version}`, output }),
      ]),
    onSuccess: (ready) =>
      writeInvalidUtf8Inputs(ready.directory).pipe(
        Effect.flatMap((inputs) => probeBins({ published, ...ready, inputs })),
      ),
  });
});

/** @internal */
export const probeInstalledPackage = probePackage;
