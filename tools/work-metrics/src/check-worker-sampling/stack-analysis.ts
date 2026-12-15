import { Array as Arr, Effect, Option, String as Str, pipe } from "effect";
import { Visitor, parse } from "vite-plus";

import {
  basenamePosix,
  collectTopLevelBindings,
  findObjectProperty,
  isNonEmptyArrayOrRef,
  resolveBoolean,
  resolveNumber,
  resolveObject,
  resolveString,
} from "./ast-helpers.ts";
import type { CallExprNode, ExprNode, ObjExprNode, ProgramNode } from "./ast-helpers.ts";

/** @hime5 work-metrics.stack-analysis.full-sample-rate */
const FULL_SAMPLE_RATE = 1;

/** @hime5 work-metrics.stack-analysis.zero */
const ZERO = 0;

/** @hime5 work-metrics.stack-analysis.alchemy-prefix */
const ALCHEMY_PREFIX = "alchemy";

/** @hime5 work-metrics.stack-analysis.ts-suffix */
const TS_SUFFIX = ".ts";

/** @hime5 work-metrics.stack-analysis.traced-props */
const TRACED_PROPS = ["tracedStackProps", "bootstrapTracedStackProps"];

/** @hime5 work-metrics.stack-analysis.sampled-props */
const SAMPLED_PROPS = ["sampledStackProps", "bootstrapSampledStackProps"];

/** @hime5 work-metrics.stack-analysis.worker-declaration */
export type WorkerDeclaration = Readonly<{
  workerId: string;
  mainPath: Option.Option<string>;
  hasCrons: boolean;
  hasQueues: boolean;
  enablesExplicitObservability: boolean;
  hasExplicitSampling: boolean;
  disablesInvocationLogsAndTraces: boolean;
}>;

/** @hime5 work-metrics.stack-analysis.stack-analysis */
export type StackAnalysis = Readonly<{
  usesDefaultFullRecording: boolean;
  localAlchemyImports: readonly string[];
  workers: readonly WorkerDeclaration[];
}>;

const isWorkersWorkerCall = (call: CallExprNode): boolean => {
  if (call.callee.type !== "MemberExpression") {
    return false;
  }
  const { object, property } = call.callee;
  return (
    object.type === "Identifier" &&
    object.name === "Workers" &&
    property.type === "Identifier" &&
    property.name === "Worker"
  );
};

const isIdentifierCallee = (call: CallExprNode, name: string): boolean =>
  call.callee.type === "Identifier" && call.callee.name === name;

const isBelowFullRate = (rate: Option.Option<number>): boolean =>
  Option.match(rate, {
    onNone: () => false,
    onSome: (value) => value < FULL_SAMPLE_RATE,
  });

const hasSamplingRateInOptions = (
  obj: Option.Option<ObjExprNode>,
  bindings: ReadonlyMap<string, ExprNode>,
): boolean => {
  if (Option.isNone(obj)) {
    return false;
  }
  const traceRate = resolveNumber(findObjectProperty(obj.value, "traceSampleRate"), bindings);
  const logRate = resolveNumber(findObjectProperty(obj.value, "logSampleRate"), bindings);
  return isBelowFullRate(traceRate) || isBelowFullRate(logRate);
};

const readHeadSamplingRate = (
  obj: Option.Option<ObjExprNode>,
  bindings: ReadonlyMap<string, ExprNode>,
): Option.Option<number> =>
  pipe(
    obj,
    Option.flatMap((target) =>
      Option.orElse(resolveNumber(findObjectProperty(target, "headSamplingRate"), bindings), () =>
        resolveNumber(findObjectProperty(target, "head_sampling_rate"), bindings),
      ),
    ),
  );

const readInvocationLogs = (
  logsObj: Option.Option<ObjExprNode>,
  bindings: ReadonlyMap<string, ExprNode>,
): Option.Option<boolean> =>
  pipe(
    logsObj,
    Option.flatMap((target) =>
      Option.orElse(resolveBoolean(findObjectProperty(target, "invocationLogs"), bindings), () =>
        resolveBoolean(findObjectProperty(target, "invocation_logs"), bindings),
      ),
    ),
  );

const readEnabled = (
  obj: Option.Option<ObjExprNode>,
  bindings: ReadonlyMap<string, ExprNode>,
): Option.Option<boolean> =>
  pipe(
    obj,
    Option.flatMap((target) => resolveBoolean(findObjectProperty(target, "enabled"), bindings)),
  );

const analyzeWorkerObservability = (
  obsObj: Option.Option<ObjExprNode>,
  bindings: ReadonlyMap<string, ExprNode>,
): Readonly<{
  enablesExplicitObservability: boolean;
  hasExplicitSampling: boolean;
  disablesInvocationLogsAndTraces: boolean;
}> => {
  if (Option.isNone(obsObj)) {
    return {
      enablesExplicitObservability: false,
      hasExplicitSampling: false,
      disablesInvocationLogsAndTraces: false,
    };
  }
  const logsObj = resolveObject(findObjectProperty(obsObj.value, "logs"), bindings);
  const tracesObj = resolveObject(findObjectProperty(obsObj.value, "traces"), bindings);
  const tracesEnabled = readEnabled(tracesObj, bindings);
  const enablesExplicitObservability =
    Option.getOrElse(readEnabled(obsObj, bindings), () => false) ||
    Option.getOrElse(readEnabled(logsObj, bindings), () => false) ||
    Option.getOrElse(tracesEnabled, () => false);
  const hasExplicitSampling =
    isBelowFullRate(readHeadSamplingRate(obsObj, bindings)) ||
    isBelowFullRate(readHeadSamplingRate(logsObj, bindings)) ||
    isBelowFullRate(readHeadSamplingRate(tracesObj, bindings));
  const disablesInvocationLogsAndTraces =
    !Option.getOrElse(readInvocationLogs(logsObj, bindings), () => true) &&
    !Option.getOrElse(tracesEnabled, () => true);
  return { enablesExplicitObservability, hasExplicitSampling, disablesInvocationLogsAndTraces };
};

const buildWorkerFromConfig = (
  workerId: string,
  configObj: ObjExprNode,
  bindings: ReadonlyMap<string, ExprNode>,
): WorkerDeclaration => {
  const obsObj = resolveObject(findObjectProperty(configObj, "observability"), bindings);
  const obs = analyzeWorkerObservability(obsObj, bindings);
  return {
    workerId,
    mainPath: resolveString(findObjectProperty(configObj, "main"), bindings),
    hasCrons: isNonEmptyArrayOrRef(findObjectProperty(configObj, "crons"), bindings),
    hasQueues:
      isNonEmptyArrayOrRef(findObjectProperty(configObj, "queues"), bindings) ||
      isNonEmptyArrayOrRef(findObjectProperty(configObj, "queue"), bindings),
    enablesExplicitObservability: obs.enablesExplicitObservability,
    hasExplicitSampling: obs.hasExplicitSampling,
    disablesInvocationLogsAndTraces: obs.disablesInvocationLogsAndTraces,
  };
};

const nonSpreadArgAt = (call: CallExprNode, index: number): Option.Option<ExprNode> =>
  pipe(
    Arr.get(call.arguments, index),
    Option.flatMap((arg) => {
      if (arg.type === "SpreadElement") {
        return Option.none();
      }
      return Option.some(arg);
    }),
  );

const extractWorkerDeclaration = (
  call: CallExprNode,
  bindings: ReadonlyMap<string, ExprNode>,
): Option.Option<WorkerDeclaration> => {
  const firstArg = nonSpreadArgAt(call, ZERO);
  const configObj = resolveObject(nonSpreadArgAt(call, FULL_SAMPLE_RATE), bindings);
  if (Option.isNone(firstArg) || Option.isNone(configObj)) {
    return Option.none();
  }
  const workerId = Option.getOrElse(resolveString(firstArg, bindings), () => "(unnamed-worker)");
  return Option.some(buildWorkerFromConfig(workerId, configObj.value, bindings));
};

const isLocalAlchemySpecifier = (specifier: string): boolean => {
  if (!Str.startsWith("./")(specifier)) {
    return false;
  }
  const base = basenamePosix(specifier);
  return Str.startsWith(ALCHEMY_PREFIX)(base) && Str.endsWith(TS_SUFFIX)(base);
};

const firstNonSpreadArg = (call: CallExprNode): Option.Option<ExprNode> =>
  pipe(
    Arr.get(call.arguments, ZERO),
    Option.flatMap((arg) => {
      if (arg.type === "SpreadElement") {
        return Option.none();
      }
      return Option.some(arg);
    }),
  );

const workerFromCall = (
  node: CallExprNode,
  bindings: ReadonlyMap<string, ExprNode>,
): Option.Option<WorkerDeclaration> => {
  if (isWorkersWorkerCall(node)) {
    return extractWorkerDeclaration(node, bindings);
  }
  return Option.none();
};

const callsSampled = (call: CallExprNode): boolean =>
  pipe(
    SAMPLED_PROPS,
    Arr.some((name) => isIdentifierCallee(call, name)),
  );

const inspectStackCall = (
  node: CallExprNode,
  bindings: ReadonlyMap<string, ExprNode>,
): Readonly<{
  traced: boolean;
  sampled: boolean;
  unsampledTracing: boolean;
  sampledTracing: boolean;
  worker: Option.Option<WorkerDeclaration>;
}> => {
  let traced = false;
  let sampled = callsSampled(node);
  if (isIdentifierCallee(node, "Stack")) {
    for (const arg of node.arguments) {
      traced ||= arg.type === "Identifier" && pipe(TRACED_PROPS, Arr.contains(arg.name));
      sampled ||= arg.type === "CallExpression" && callsSampled(arg);
    }
  }
  const isTracing = isIdentifierCallee(node, "withWorkersTracing");
  const optionsObj = resolveObject(firstNonSpreadArg(node), bindings);
  const hasRates = isTracing && hasSamplingRateInOptions(optionsObj, bindings);
  return {
    traced,
    sampled,
    unsampledTracing: isTracing && !hasRates,
    sampledTracing: hasRates,
    worker: workerFromCall(node, bindings),
  };
};

const collectStackAnalysis = (program: ProgramNode): StackAnalysis => {
  const bindings = collectTopLevelBindings(program);
  const flags = { traced: false, sampled: false, unsampledTracing: false, sampledTracing: false };
  const localAlchemyImports: string[] = [];
  const workers: WorkerDeclaration[] = [];

  new Visitor({
    ImportDeclaration(node): void {
      if (isLocalAlchemySpecifier(node.source.value)) {
        localAlchemyImports.push(node.source.value);
      }
    },
    CallExpression(node): void {
      const info = inspectStackCall(node, bindings);
      flags.traced ||= info.traced;
      flags.sampled ||= info.sampled;
      flags.unsampledTracing ||= info.unsampledTracing;
      flags.sampledTracing ||= info.sampledTracing;
      if (Option.isSome(info.worker)) {
        workers.push(info.worker.value);
      }
    },
  }).visit(program);

  return {
    usesDefaultFullRecording:
      !flags.sampled && !flags.sampledTracing && (flags.traced || flags.unsampledTracing),
    localAlchemyImports,
    workers,
  };
};

export const analyzeStackFile = Effect.fn("samplingGuard.analyzeStack")(function* analyzeStackFile(
  filePath: string,
  source: string,
) {
  const parsed = yield* Effect.promise(() => parse(filePath, source));
  return collectStackAnalysis(parsed.program);
});
