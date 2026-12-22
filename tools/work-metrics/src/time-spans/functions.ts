import { afterPrefix, joinAll, segments } from "@r_masseater/quinvaro";
import type { profilesInFile } from "@r_masseater/workers-otel/vitest-otlp/collector-files";
import {
  Array as Arr,
  Number as Num,
  Option,
  Order,
  Record as Rec,
  String as Str,
  pipe,
} from "effect";
import type { Effect } from "effect";

import { table } from "#/markdown.ts";

import { NANOS_PER_SECOND, SEPARATOR, round } from "./spans.ts";
import type { TimedSpan } from "./spans.ts";

type ProfileFrame = Effect.Success<ReturnType<typeof profilesInFile>>[number]["frames"][number];
type ReceivedProfileSample = Effect.Success<ReturnType<typeof profilesInFile>>[number];

/** @hime5 work-metrics.functions.function-cost */
export type FunctionCost = Readonly<{
  span: string;
  function: string;
  location: string;
  seconds: number;
  percentOfSpan: number;
}>;

type Sampled = Omit<FunctionCost, "percentOfSpan">;

/** @hime5 work-metrics.functions.span-functions */
type SpanFunctions = Readonly<{ seconds: number; costs: readonly FunctionCost[] }>;

/** @hime5 work-metrics.functions.sample-unit */
const SAMPLE_UNIT = "nanoseconds";

/** @hime5 work-metrics.functions.no-span */
const NO_SPAN = "(no span)";

/** @hime5 work-metrics.functions.anonymous */
const ANONYMOUS = "(anonymous)";

/** @hime5 work-metrics.functions.per-span */
const FUNCTIONS_PER_SPAN = 5;

/** @hime5 work-metrics.functions.percent */
const PERCENT = 100;

/** @hime5 work-metrics.functions.columns */
const COLUMNS = ["function", "location", "seconds", "percentOfSpan"];

/** @hime5 work-metrics.functions.file-scheme */
const FILE_SCHEME = "file://";

/** @hime5 work-metrics.functions.dependency-directory */
const DEPENDENCY_DIRECTORY = "node_modules";

const nonEmpty = (text: string): Option.Option<string> =>
  pipe(text, Option.liftPredicate(Str.isNonEmpty));

const isDependencyDirectory = (part: string): boolean => part === DEPENDENCY_DIRECTORY;

const shortFile = (file: string): string => {
  const path = Option.getOrElse(afterPrefix(FILE_SCHEME)(file), () => file);
  const parts = segments(path);
  if (!Arr.contains(parts, DEPENDENCY_DIRECTORY)) {
    return path;
  }
  return pipe(
    parts,
    Arr.reverse,
    Arr.takeWhile((part) => !isDependencyDirectory(part)),
    Arr.reverse,
    joinAll,
  );
};

const locationOf = (frame: ProfileFrame): string =>
  pipe(
    nonEmpty(frame.file),
    Option.map((file) => `${shortFile(file)}:${String(frame.line)}`),
    Option.getOrElse(() => ""),
  );

const functionOf = (frame: ProfileFrame): string =>
  Option.getOrElse(nonEmpty(frame.name), () => ANONYMOUS);

const spanOf =
  (names: ReadonlyMap<string, string>) =>
  (sample: ReceivedProfileSample): string =>
    pipe(
      Option.fromNullishOr(sample.spanId),
      Option.flatMapNullishOr((id) => names.get(id)),
      Option.getOrElse(() => NO_SPAN),
    );

const sampledOf =
  (names: ReadonlyMap<string, string>) =>
  (sample: ReceivedProfileSample): readonly Sampled[] =>
    pipe(
      Arr.head(sample.frames),
      Option.filter(() => sample.unit === SAMPLE_UNIT),
      Option.map((leaf) => ({
        span: spanOf(names)(sample),
        function: functionOf(leaf),
        location: locationOf(leaf),
        seconds: sample.value / NANOS_PER_SECOND,
      })),
      Option.toArray,
    );

const secondsIn = (entries: readonly Sampled[]): number =>
  Num.sumAll(
    pipe(
      entries,
      Arr.map((entry) => entry.seconds),
    ),
  );

const summed = (entries: Arr.NonEmptyReadonlyArray<Sampled>): Sampled => ({
  ...Arr.headNonEmpty(entries),
  seconds: secondsIn(entries),
});

const bySeconds = Order.flip(Order.mapInput(Num.Order, (entry: Sampled) => entry.seconds));

const bySpanSeconds = Order.flip(
  Order.mapInput(Num.Order, (group: SpanFunctions) => group.seconds),
);

const spanFunctions = (entries: Arr.NonEmptyReadonlyArray<Sampled>): SpanFunctions => {
  const seconds = secondsIn(entries);
  const functions = pipe(
    entries,
    Arr.groupBy((entry) => `${entry.function}${SEPARATOR}${entry.location}`),
    Rec.values,
    Arr.map(summed),
  );
  const costs = pipe(
    Arr.sort(functions, bySeconds),
    Arr.map((entry) => ({
      ...entry,
      seconds: round(entry.seconds),
      percentOfSpan: round((entry.seconds / seconds) * PERCENT),
    })),
  );
  return { seconds, costs };
};

/** @internal */
export const functionCosts = (
  spans: readonly TimedSpan[],
  samples: readonly ReceivedProfileSample[],
): readonly FunctionCost[] => {
  const names = new Map(
    pipe(
      spans,
      Arr.map((span) => [span.spanId, span.name] as const),
    ),
  );
  const spanGroups = pipe(
    samples,
    Arr.flatMap(sampledOf(names)),
    Arr.groupBy((entry) => entry.span),
    Rec.values,
    Arr.map(spanFunctions),
  );
  return pipe(
    Arr.sort(spanGroups, bySpanSeconds),
    Arr.flatMap((group) => group.costs),
  );
};

const sectionOf = ([span, costs]: readonly [string, readonly FunctionCost[]]): string =>
  `### ${span}\n\n${table(COLUMNS)(Arr.take(costs, FUNCTIONS_PER_SPAN))}`;

/** @internal */
export const functionSummary =
  (top: number) =>
  (costs: readonly FunctionCost[]): string =>
    pipe(
      costs,
      Arr.groupBy((cost) => cost.span),
      Rec.toEntries,
      Arr.take(top),
      Arr.map(sectionOf),
      Arr.join("\n\n"),
    );
