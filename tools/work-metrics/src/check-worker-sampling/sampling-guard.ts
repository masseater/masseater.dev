import { SCRIPT_EXTENSION, PACKAGE_JSON_FILE } from "@r_masseater/glossary";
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
import { Command } from "effect/cli";

import { resolveRelativePosix } from "./ast-helpers.ts";
import type { ReadSourceFile } from "./ast-helpers.ts";
import { exportsWorkerEntrypoint } from "./entrypoint-check.ts";
import { analyzeStackFile } from "./stack-analysis.ts";
import type { WorkerDeclaration } from "./stack-analysis.ts";

/** @hime5 work-metrics.sampling-guard.no-violations */
const NO_VIOLATIONS = 0;

/** @hime5 work-metrics.sampling-guard.no-reasons */
const NO_REASONS = 0;

/** @hime5 work-metrics.sampling-guard.sequential */
const SEQUENTIAL = 1;

/** @hime5 work-metrics.sampling-guard.repository-root */
const REPOSITORY_ROOT = "../../../..";

/** @hime5 work-metrics.sampling-guard.stack-roots */
const STACK_ROOTS: readonly string[] = ["apps", "infra"];

/** @hime5 work-metrics.sampling-guard.alchemy-prefix */
const ALCHEMY_PREFIX = "alchemy";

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

const taggedError = Schema.TaggedError;

class UnsampledWorkersError extends taggedError<
  UnsampledWorkersError,
  { readonly brand: unique symbol }
>()("UnsampledWorkersError", {
  message: Schema.String,
}) {}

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

const hasRpcEntrypoint = Effect.fn(function* hasRpcEntrypoint(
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

const collectWorkerViolation = Effect.fn(function* collectWorkerViolation({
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
  if (allReasons.length === NO_REASONS) {
    return Option.none<SamplingViolation>();
  }
  return Option.some({
    filePath: stackFilePath,
    workerId: worker.workerId,
    reasons: allReasons,
    message: `${stackFilePath} (${worker.workerId}): unsampled default 100% observability on ${Arr.join(allReasons, ", ")} Worker. Use sampledStackProps, withWorkersTracing({ traceSampleRate / logSampleRate }), per-worker headSamplingRate < 1, or disable invocationLogs + traces.`,
  });
});

const loadImportedWorkers = Effect.fn(function* loadImportedWorkers(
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
});

const shouldInspectWorkers = (
  stackFullRecording: boolean,
  workers: readonly WorkerDeclaration[],
): boolean =>
  stackFullRecording ||
  pipe(
    workers,
    Arr.some((worker) => worker.enablesExplicitObservability),
  );

/** @hime5 work-metrics.sampling-guard.high-frequency-traffic */
const HIGH_FREQUENCY_TRAFFIC = "high-frequency";

/** @hime5 work-metrics.sampling-guard.stack-manifest */
const StackManifest = Schema.Struct({
  traffic: Schema.optionalKey(Schema.Literal(HIGH_FREQUENCY_TRAFFIC)),
});

const decodeManifest = Schema.decodeEffect(Schema.fromJsonString(StackManifest));

const receivesHighTraffic = Effect.fn(function* receivesHighTraffic(
  stackFilePath: string,
  readSource: ReadSourceFile,
) {
  const manifest = yield* readSource(resolveRelativePosix(stackFilePath, `./${PACKAGE_JSON_FILE}`));
  if (Option.isNone(manifest)) {
    return false;
  }
  const { traffic } = yield* decodeManifest(manifest.value).pipe(Effect.orDie);
  return traffic === HIGH_FREQUENCY_TRAFFIC;
});

export const checkStackFileSampling = Effect.fn(function* checkStackFileSampling(
  stackFilePath: string,
  readSource: ReadSourceFile,
) {
  const source = yield* readSource(stackFilePath);
  if (Option.isNone(source)) {
    return [];
  }
  const analysis = yield* analyzeStackFile(stackFilePath, source.value);
  const allWorkers = [
    ...analysis.workers,
    ...(yield* loadImportedWorkers(stackFilePath, analysis.localAlchemyImports, readSource)),
  ];
  if (!shouldInspectWorkers(analysis.usesDefaultFullRecording, allWorkers)) {
    return [];
  }
  const isHighFrequencyStack = yield* receivesHighTraffic(stackFilePath, readSource);
  const checked = yield* Effect.forEach(
    allWorkers,
    (worker) =>
      collectWorkerViolation({
        stackFilePath,
        worker,
        stackFullRecording: analysis.usesDefaultFullRecording,
        isHighFrequencyStack,
        readSource,
      }),
    { concurrency: SEQUENTIAL },
  );
  return Arr.sort(Arr.getSomes(checked), byFileAndWorker);
});

const listAlchemyFilesInDir = Effect.fn(function* listAlchemyFilesInDir(stackDir: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const children = yield* fs
    .readDirectory(stackDir)
    .pipe(Effect.catchReason("PlatformError", "NotFound", () => Effect.succeed(EMPTY_STRINGS)));
  return pipe(
    children,
    Arr.filter(
      (name) => Str.startsWith(ALCHEMY_PREFIX)(name) && Str.endsWith(SCRIPT_EXTENSION.ts)(name),
    ),
    Arr.map((name) => path.join(stackDir, name)),
  );
});

/** @internal */
export const discoverAlchemyStackFiles = Effect.fn(function* discoverAlchemyStackFiles(
  repoRoot: string,
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const files: string[] = [];
  for (const root of STACK_ROOTS) {
    const rootDir = path.join(repoRoot, root);
    const dirs = yield* fs
      .readDirectory(rootDir)
      .pipe(Effect.catchReason("PlatformError", "NotFound", () => Effect.succeed(EMPTY_STRINGS)));
    for (const dirName of dirs) {
      const found = yield* listAlchemyFilesInDir(path.join(rootDir, dirName));
      files.push(...found);
    }
  }
  return Arr.sort(files, Str.Order);
});

const makeDiskReader =
  (fs: FileSystem.FileSystem): ReadSourceFile =>
  (filePath) =>
    fs.readFileString(filePath).pipe(
      Effect.asSome,
      Effect.catchReason("PlatformError", "NotFound", () => Effect.succeedNone),
      Effect.orDie,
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
export const checkRepositoryWorkerSampling = Effect.fn(function* checkRepositoryWorkerSampling(
  repoRoot: string,
) {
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
});

/** @hime5 work-metrics.sampling-guard.sampled */
const sampled = Effect.gen(function* sampled() {
  const path = yield* Path.Path;
  const repoRoot = path.resolve(import.meta.dirname, REPOSITORY_ROOT);
  const violations = yield* checkRepositoryWorkerSampling(repoRoot);
  if (violations.length > NO_VIOLATIONS) {
    yield* Effect.forEach(violations, (violation) => Console.error(violation.message), {
      concurrency: SEQUENTIAL,
    });
    return yield* UnsampledWorkersError.make({
      message: `Found ${String(violations.length)} unsampled Worker(s).`,
    });
  }
  return yield* Effect.void;
});

/**
 * @hime5 work-metrics.sampling-guard.check-worker-sampling
 * @internal
 */
export const checkWorkerSampling = Command.make("check-worker-sampling", {}, () => sampled);
