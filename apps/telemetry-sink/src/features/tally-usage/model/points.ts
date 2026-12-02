import {
  Array as Arr,
  Effect,
  Option,
  Order,
  Record as Rec,
  Schema,
  String as Str,
  pipe,
} from "effect";

import type { UsageCount } from "#/entities/usage/index.ts";

const CALLS_METRIC = "code.usage.calls";
const UNKNOWN = "";
const NO_CALLS = 0;
const SEPARATOR = "\u0000";

const noItems = Effect.succeed([]);
const unknownText = Effect.succeed(UNKNOWN);
const noCalls = Effect.succeed(NO_CALLS);
const emptySum = Effect.succeed({ dataPoints: [] });
const emptyResource = Effect.succeed({ attributes: [] });

const listOf = <Item extends Schema.Top>(
  item: Item,
): Schema.withDecodingDefaultKey<Schema.$Array<Item>> =>
  Schema.Array(item).pipe(Schema.withDecodingDefaultKey(noItems));

const Text = Schema.String.pipe(Schema.withDecodingDefaultKey(unknownText));

const AnyValue = Schema.Struct({ stringValue: Text });

const KeyValue = Schema.Struct({ key: Schema.String, value: AnyValue });

const Count = Schema.Union([Schema.String, Schema.Finite]);

const DataPoint = Schema.Struct({
  attributes: listOf(KeyValue),
  asInt: Count.pipe(Schema.withDecodingDefaultKey(noCalls)),
});

const Sum = Schema.Struct({ dataPoints: listOf(DataPoint) });

const Metric = Schema.Struct({
  name: Schema.String,
  sum: Sum.pipe(Schema.withDecodingDefaultKey(emptySum)),
});

const Scope = Schema.Struct({ metrics: listOf(Metric) });

const Resource = Schema.Struct({ attributes: listOf(KeyValue) });

const ResourceMetrics = Schema.Struct({
  resource: Resource.pipe(Schema.withDecodingDefaultKey(emptyResource)),
  scopeMetrics: listOf(Scope),
});

const Body = Schema.Struct({ resourceMetrics: listOf(ResourceMetrics) });

const Export = Schema.fromJsonString(Body);

const decodeExport = Schema.decodeOption(Export);

type Attribute = typeof KeyValue.Type;
type Point = typeof DataPoint.Type;
type Resources = typeof ResourceMetrics.Type;

const valueOf =
  (attributes: readonly Attribute[]) =>
  (key: string): string =>
    pipe(
      attributes,
      Arr.findFirst((attribute) => attribute.key === key),
      Option.match({ onNone: () => UNKNOWN, onSome: (attribute) => attribute.value.stringValue }),
    );

const callsOf = (point: Point): number => {
  const calls = Number(point.asInt);
  if (Number.isSafeInteger(calls) && calls >= NO_CALLS) {
    return calls;
  }
  return NO_CALLS;
};

const countOf =
  (day: string, repository: string) =>
  (point: Point): UsageCount => {
    const value = valueOf(point.attributes);
    return {
      day,
      repository,
      library: value("code.library"),
      version: value("code.library.version"),
      kind: value("code.export.kind"),
      name: value("code.export"),
      calls: callsOf(point),
    };
  };

const isNamed = (count: UsageCount): boolean =>
  Str.isNonEmpty(count.library) && Str.isNonEmpty(count.name);

const countsOf =
  (day: string) =>
  (resources: Resources): readonly UsageCount[] => {
    const repository = valueOf(resources.resource.attributes)("vcs.repository.name");
    return pipe(
      resources.scopeMetrics,
      Arr.flatMap((scope) => scope.metrics),
      Arr.filter((metric) => metric.name === CALLS_METRIC),
      Arr.flatMap((metric) => metric.sum.dataPoints),
      Arr.map(countOf(day, repository)),
      Arr.filter(isNamed),
    );
  };

const keyOf = (count: UsageCount): string =>
  Arr.join([count.repository, count.library, count.version, count.kind, count.name], SEPARATOR);

const addCalls = (sum: number, count: UsageCount): number => sum + count.calls;

const total = (group: Arr.NonEmptyReadonlyArray<UsageCount>): UsageCount => ({
  ...Arr.headNonEmpty(group),
  calls: Arr.reduce(group, NO_CALLS, addCalls),
});

const merged = (counts: readonly UsageCount[]): readonly UsageCount[] =>
  pipe(counts, Arr.groupBy(keyOf), Rec.values, Arr.map(total), Arr.sortWith(keyOf, Order.String));

export const usageCountsOf =
  (day: string) =>
  (text: string): readonly UsageCount[] =>
    pipe(
      decodeExport(text),
      Option.map((body) => pipe(body.resourceMetrics, Arr.flatMap(countsOf(day)))),
      Option.map(merged),
      Option.getOrElse((): readonly UsageCount[] => []),
    );
