import { Array as Arr, Effect, Option, Order, Record as Rec, String as Str, pipe } from "effect";

import type { Database } from "#/db/index.server.ts";
import { READ_RECORD } from "#/db/index.ts";
import type { StorageFailed } from "#/db/index.ts";

import { ofRecord, stringsAt } from "./life-entry.ts";
import type { Entry } from "./life-entry.ts";
import { refOf, textAt } from "./life-record.ts";
import type { Body } from "./life-record.ts";
import { scanAll } from "./life-store.server.ts";
import { countOf, usageOf } from "./life-usage.ts";
import type { Usage } from "./life-usage.ts";
import { metricKeysOf } from "./life-vocabulary.server.ts";

/** @hime5 watashi-mcp.life-vocabulary-read.server.no-use */
const NO_USE: Usage = { count: 0, first: "", last: "" };

/** @hime5 watashi-mcp.life-record.life-vocabulary-read.definition */
type Definition = Body & Readonly<{ ref: string }> & Usage;

/** @hime5 watashi-mcp.life-record.life-vocabulary-read.vocabulary */
export type Vocabulary = Readonly<{
  kinds: readonly Definition[];
  metrics: readonly Definition[];
  people: Readonly<Record<string, Usage>>;
  places: Readonly<Record<string, Usage>>;
  tags: Readonly<Record<string, Usage>>;
  topics: Readonly<Record<string, number>>;
}>;

const definitionOf =
  (usage: Readonly<Record<string, Usage>>) =>
  (entry: Entry): Definition => ({
    ref: refOf(entry.row),
    ...entry.body,
    ...pipe(
      Rec.get(usage, entry.row.label),
      Option.getOrElse(() => NO_USE),
    ),
  });

const labelOf = (entry: Entry): string => entry.row.label;

const listOf = (
  definitions: readonly Entry[],
  usage: Readonly<Record<string, Usage>>,
): readonly Definition[] =>
  pipe(definitions, Arr.sortWith(labelOf, Order.String), Arr.map(definitionOf(usage)));

const labelKeys = (entry: Entry): readonly string[] => [entry.row.label];

const metricKeys = (entry: Entry): readonly string[] => metricKeysOf(entry.body);

const placeKeys = (entry: Entry): readonly string[] =>
  pipe([textAt("place")(entry.body)], Arr.filter(Str.isNonEmpty));

const vocabularyOf = (entries: readonly Entry[]): Vocabulary => {
  const events = pipe(entries, Arr.filter(ofRecord("life_event")));
  const facts = pipe(entries, Arr.filter(ofRecord("profile_fact")));
  const kinds = pipe(entries, Arr.filter(ofRecord("event_kind")));
  const metrics = pipe(entries, Arr.filter(ofRecord("metric_definition")));
  return {
    kinds: listOf(kinds, usageOf(labelKeys)(events)),
    metrics: listOf(metrics, usageOf(metricKeys)(events)),
    people: usageOf(stringsAt("people"))(events),
    places: usageOf(placeKeys)(events),
    tags: usageOf(stringsAt("tags"))(entries),
    topics: countOf(labelOf)(facts),
  };
};

/** @hime5 watashi-mcp.life-vocabulary-read.server.read-vocabulary */
export const readVocabulary: Effect.Effect<Vocabulary, StorageFailed, Database> = scanAll([
  READ_RECORD.eventKind,
  READ_RECORD.metricDefinition,
  READ_RECORD.lifeEvent,
  READ_RECORD.profileFact,
  READ_RECORD.mediaItem,
]).pipe(Effect.map(vocabularyOf));
