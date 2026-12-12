import {
  Array as Arr,
  Console,
  Effect,
  FileSystem,
  Option,
  Order,
  Path,
  Schema,
  String as Str,
  pipe,
} from "effect";

import { normalizePosixPath, resolveRelativePosix } from "./ast-helpers.ts";
import type { ReadSourceFile } from "./ast-helpers.ts";
import { exportsWorkerEntrypoint } from "./entrypoint-check.ts";
import { analyzeStackFile } from "./stack-analysis.ts";
import type { WorkerDeclaration } from "./stack-analysis.ts";

/** @hime5 work-metrics.sampling-guard.zero */
const ZERO = 0;

/** @hime5 work-metrics.sampling-guard.sequential */
const SEQUENTIAL = 1;

/** @hime5 work-metrics.sampling-guard.parent-offset */
const PARENT_OFFSET = 2;

/** @hime5 work-metrics.sampling-guard.high-frequency-stacks */
const HIGH_FREQUENCY_STACKS: ReadonlySet<string> = new Set(["task-cache", "telemetry-sink"]);

/** @hime5 work-metrics.sampling-guard.stack-roots */
const STACK_ROOTS: readonly string[] = ["apps", "infra"];

/** @hime5 work-metrics.sampling-guard.alchemy-prefix */
const ALCHEMY_PREFIX = "alchemy";

/** @hime5 work-metrics.sampling-guard.ts-suffix */
const TS_SUFFIX = ".ts";

/** @hime5 work-metrics.sampling-guard.empty-strings */
const EMPTY_STRINGS: readonly string[] = [];

/** @hime5 work-metrics.sampling-guard.violation-reason */
export type ViolationReason = "cron" | "queue" | "high-frequency-stack" | "rpc-entrypoint";

/** @hime5 work-metrics.sampling-guard.violation */
export type SamplingViolation = Readonly<{
  filePath: string;
  workerId: string;
  reasons: readonly ViolationReason[];
  message: string;
}>;

/** @hime5 work-metrics.sampling-guard.tagged-error */
const taggedError = Schema.TaggedError;

class UnsampledWorkersError extends taggedError<
  UnsampledWorkersError,
  { readonly brand: unique symbol }
>()("UnsampledWorkersError", {
  message: Schema.String,
}) {}

const stackDirectoryName = (filePath: string): string => {
  const segments = Str.split("/")(normalizePosixPath(filePath));
  const parentIndex = segments.length - PARENT_OFFSET;
  if (parentIndex < ZERO) {
    return "";
  }
  return Option.getOrElse(Arr.get(segments, parentIndex), () => "");
};

const byFileAndWorker: Order.Order<SamplingViolation> = Order.combine(
  Order.mapInput(Str.Order, (violation: SamplingViolation) => violation.filePath),
  Order.mapInput(Str.Order, (violation: SamplingViolation) => violation.workerId),
);

const staticWorkerReasons = (
  worker: WorkerDeclaration,
  isHighFrequencyStack: boolean,
): readonly ViolationReason[] => {
  const reasons: ViolationReason[] = [];
  if (worker.hasCrons) {
    reasons.push("cron");
  }
  if (worker.hasQueues) {
    reasons.push("queue");
  }
  if (isHighFrequencyStack) {
    reasons.push("high-frequency-stack");
  }
  return reasons;
};

const hasRpcEntrypoint = Effect.fn("samplingGuard.hasRpc")(function* hasRpcEntrypoint(
  stackFilePath: string,
  mainPath: Option.Option<string>,
  readSource: ReadSourceFile,
) {
  if (Option.isNone(mainPath)) {
    return false;
  }
  const mainFilePath = resolveRelativePosix(stackFilePath, mainPath.value);
  return yield* exportsWorkerEntrypoint(mainFilePath, readSource);
});

const collectWorkerViolation = Effect.fn("samplingGuard.workerViolation")(
  function* collectWorkerViolation({
    stackFilePath,
    worker,
    stackFullRecording,
    isHighFrequencyStack,
    readSource,
  }: Readonly<{
    stackFilePath: string;
    worker: WorkerDeclaration;
    stackFullRecording: boolean;
    isHighFrequencyStack: boolean;
    readSource: ReadSourceFile;
  }>) {
    if (
      (!stackFullRecording && !worker.enablesExplicitObservability) ||
      worker.hasExplicitSampling ||
      worker.disablesInvocationLogsAndTraces
    ) {
      return Option.none<SamplingViolation>();
    }
    const allReasons: ViolationReason[] = [...staticWorkerReasons(worker, isHighFrequencyStack)];
    if (yield* hasRpcEntrypoint(stackFilePath, worker.mainPath, readSource)) {
      allReasons.push("rpc-entrypoint");
    }
    if (allReasons.length === ZERO) {
      return Option.none<SamplingViolation>();
    }
    return Option.some({
      filePath: stackFilePath,
      workerId: worker.workerId,
      reasons: allReasons,
      message: `${stackFilePath} (${worker.workerId}): unsampled default 100% observability on ${Arr.join(allReasons, ", ")} Worker. Use sampledStackProps, withWorkersTracing({ traceSampleRate / logSampleRate }), per-worker headSamplingRate < 1, or disable invocationLogs + traces.`,
    });
  },
);

const loadImportedWorkers = Effect.fn("samplingGuard.importedWorkers")(
  function* loadImportedWorkers(
    stackFilePath: string,
    localImports: readonly string[],
    readSource: ReadSourceFile,
  ) {
    const workers: WorkerDeclaration[] = [];
    for (const localImport of localImports) {
      const importedPath = resolveRelativePosix(stackFilePath, localImport);
      const importedSource = yield* readSource(importedPath);
      if (Option.isSome(importedSource)) {
        const importedAnalysis = yield* analyzeStackFile(importedPath, importedSource.value);
        workers.push(...importedAnalysis.workers);
      }
    }
    return workers;
  },
);

const shouldInspectWorkers = (
  stackFullRecording: boolean,
  workers: readonly WorkerDeclaration[],
): boolean =>
  stackFullRecording ||
  pipe(
    workers,
    Arr.some((worker) => worker.enablesExplicitObservability),
  );

export const checkStackFileSampling = Effect.fn("samplingGuard.checkStack")(
  function* checkStackFileSampling(stackFilePath: string, readSource: ReadSourceFile) {
    const source = yield* readSource(stackFilePath);
    if (Option.isNone(source)) {
      return [];
    }
    const analysis = yield* analyzeStackFile(stackFilePath, source.value);
    const imported = yield* loadImportedWorkers(
      stackFilePath,
      analysis.localAlchemyImports,
      readSource,
    );
    const allWorkers = [...analysis.workers, ...imported];
    if (!shouldInspectWorkers(analysis.usesDefaultFullRecording, allWorkers)) {
      return [];
    }
    const checked = yield* Effect.forEach(
      allWorkers,
      (worker) =>
        collectWorkerViolation({
          stackFilePath,
          worker,
          stackFullRecording: analysis.usesDefaultFullRecording,
          isHighFrequencyStack: HIGH_FREQUENCY_STACKS.has(stackDirectoryName(stackFilePath)),
          readSource,
        }),
      { concurrency: SEQUENTIAL },
    );
    return Arr.sort(Arr.getSomes(checked), byFileAndWorker);
  },
);

const listAlchemyFilesInDir = Effect.fn("samplingGuard.listAlchemyDir")(
  function* listAlchemyFilesInDir(stackDir: string) {
    const fs = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const children = yield* fs
      .readDirectory(stackDir)
      .pipe(Effect.orElseSucceed(() => EMPTY_STRINGS));
    return pipe(
      children,
      Arr.filter((name) => Str.startsWith(ALCHEMY_PREFIX)(name) && Str.endsWith(TS_SUFFIX)(name)),
      Arr.map((name) => path.join(stackDir, name)),
    );
  },
);

/** @internal */
export const discoverAlchemyStackFiles = Effect.fn("samplingGuard.discover")(
  function* discoverAlchemyStackFiles(repoRoot: string) {
    const fs = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const files: string[] = [];
    for (const root of STACK_ROOTS) {
      const rootDir = path.join(repoRoot, root);
      const dirs = yield* fs.readDirectory(rootDir).pipe(Effect.orElseSucceed(() => EMPTY_STRINGS));
      for (const dirName of dirs) {
        const found = yield* listAlchemyFilesInDir(path.join(rootDir, dirName));
        files.push(...found);
      }
    }
    return Arr.sort(files, Str.Order);
  },
);

const makeDiskReader =
  (fs: FileSystem.FileSystem): ReadSourceFile =>
  (filePath) =>
    fs.readFileString(filePath).pipe(
      Effect.asSome,
      Effect.orElseSucceed(() => Option.none()),
    );

const relativizeViolation =
  (repoRoot: string, path: Path.Path) =>
  (violation: SamplingViolation): SamplingViolation => {
    const rel = path.relative(repoRoot, violation.filePath);
    return {
      ...violation,
      filePath: rel,
      message: Str.replace(violation.filePath, rel)(violation.message),
    };
  };

/** @internal */
export const checkRepositoryWorkerSampling = Effect.fn("samplingGuard.checkRepo")(
  function* checkRepositoryWorkerSampling(repoRoot: string) {
    const fs = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const readDiskSource = makeDiskReader(fs);
    const stackFiles = yield* discoverAlchemyStackFiles(repoRoot);
    const perFile = yield* Effect.forEach(
      stackFiles,
      (filePath) => checkStackFileSampling(filePath, readDiskSource),
      { concurrency: SEQUENTIAL },
    );
    const relative = pipe(perFile, Arr.flatten, Arr.map(relativizeViolation(repoRoot, path)));
    return Arr.sort(relative, byFileAndWorker);
  },
);

/** @internal */
export const runCheckWorkerSampling = Effect.fn("samplingGuard.cli")(
  function* runCheckWorkerSampling(fromDir: string) {
    const path = yield* Path.Path;
    const repoRoot = path.resolve(fromDir, "../../..");
    const violations = yield* checkRepositoryWorkerSampling(repoRoot);
    if (violations.length > ZERO) {
      yield* Effect.forEach(violations, (violation) => Console.error(violation.message), {
        concurrency: SEQUENTIAL,
      });
      return yield* UnsampledWorkersError.make({
        message: `Found ${String(violations.length)} unsampled Worker(s).`,
      });
    }
    return yield* Effect.void;
  },
);
