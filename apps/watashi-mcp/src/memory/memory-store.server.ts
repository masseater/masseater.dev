import { MemoView } from "@masseater.dev/watashi-protocol";
import { and, desc, eq, like, or } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import {
  Array as Arr,
  Effect,
  Number as Num,
  Option,
  Order,
  Schema,
  String as Str,
  pipe,
} from "effect";

import type { Database } from "#/db/index.server.ts";
import { anyTermMatches, query, termsOf } from "#/db/index.server.ts";
import { memory, NO_GROUP } from "#/db/index.ts";
import type { Memory, MemoryKind, StorageFailed } from "#/db/index.ts";
import type { Body } from "#/life-record/index.ts";
import { timeOut } from "#/life-record/index.ts";

import { MemorySource } from "./memory-source.ts";
import type { MemorySourceValue } from "./memory-source.ts";

/** @hime5 watashi-mcp.memory.memory-store.reach */
export type Reach = Readonly<{ owner: boolean; group: Option.Option<string> }>;

/** @hime5 watashi-mcp.memory-store.server.owner-reach */
export const OWNER_REACH: Reach = { owner: true, group: Option.none() };

export const reachOf = (group: string | undefined): Reach => ({
  owner: false,
  group: Option.fromUndefinedOr(group),
});

export const reaches =
  (reach: Reach) =>
  (row: Memory): boolean =>
    reach.owner ||
    row.groupName === NO_GROUP ||
    Option.exists(reach.group, (group) => group === row.groupName);

/** @hime5 watashi-mcp.memory.memory-store.memory-query */
export type MemoryQuery = Readonly<{
  query: string;
  project: Option.Option<string>;
  kind: Option.Option<MemoryKind>;
  tag: Option.Option<string>;
  reach: Reach;
  limit: number;
}>;

/** @hime5 watashi-mcp.memory.memory-store.found */
export type Found = Readonly<{ total: number; rows: readonly Memory[] }>;

/** @hime5 watashi-mcp.memory.memory-store.memory-key */
export type MemoryKey = Readonly<{ project: string; name: string }>;

/** @hime5 watashi-mcp.memory-store.server.candidate-limit */
const CANDIDATE_LIMIT = 200;

/** @hime5 watashi-mcp.memory-store.server.one-row */
const ONE_ROW = 1;

/** @hime5 watashi-mcp.memory-store.server.not-retracted */
const NOT_RETRACTED = "";

/** @hime5 watashi-mcp.memory-store.server.name-weight */
const NAME_WEIGHT = 3;

/** @hime5 watashi-mcp.memory-store.server.tag-weight */
const TAG_WEIGHT = 3;

/** @hime5 watashi-mcp.memory-store.server.description-weight */
const DESCRIPTION_WEIGHT = 2;

/** @hime5 watashi-mcp.memory-store.server.content-weight */
const CONTENT_WEIGHT = 1;

/** @hime5 watashi-mcp.memory-store.server.no-score */
const NO_SCORE = 0;

const decodeEvidence = Schema.decodeUnknownOption(
  Schema.fromJsonString(Schema.Array(Schema.String)),
);

const decodeStrings = Schema.decodeUnknownOption(
  Schema.fromJsonString(Schema.Array(Schema.String)),
);

const decodeSources = Schema.decodeUnknownOption(Schema.fromJsonString(Schema.Array(MemorySource)));

const decodeView = Schema.decodeUnknownOption(Schema.fromJsonString(MemoView));

const viewOf = (row: Memory): Body =>
  Option.match(decodeView(row.view), { onNone: () => ({}), onSome: (view) => ({ view }) });

export const evidenceOf = (row: Memory): readonly string[] =>
  pipe(
    decodeEvidence(row.evidence),
    Option.getOrElse((): readonly string[] => []),
  );

export const tagsOf = (row: Memory): readonly string[] =>
  pipe(
    decodeStrings(row.tags),
    Option.getOrElse((): readonly string[] => []),
  );

export const sourcesOf = (row: Memory): readonly MemorySourceValue[] =>
  pipe(
    decodeSources(row.sources),
    Option.getOrElse((): readonly MemorySourceValue[] => []),
  );

const groupOf = (row: Memory): Body =>
  Option.match(
    Option.liftPredicate(row.groupName, (name) => name !== NO_GROUP),
    { onNone: () => ({}), onSome: (group) => ({ group }) },
  );

const classOf = (row: Memory): Body => ({
  kind: row.kind,
  tags: tagsOf(row),
  asOf: row.asOf,
  ...groupOf(row),
});

export const memoryItem = (row: Memory): Body => ({
  ref: `memory:${row.id}`,
  store: "memory",
  project: row.project,
  name: row.name,
  description: row.description,
  content: row.content,
  evidence: evidenceOf(row),
  sources: sourcesOf(row),
  ...classOf(row),
  ...viewOf(row),
  updatedAt: timeOut(row.updatedAt),
});

export const indexItem = (row: Memory): Body => ({
  ref: `memory:${row.id}`,
  store: "memory",
  project: row.project,
  name: row.name,
  description: row.description,
  ...classOf(row),
  updatedAt: timeOut(row.updatedAt),
});

const weightOf =
  (term: string) =>
  (text: string, weight: number): number => {
    if (pipe(Str.toLowerCase(text), Str.includes(Str.toLowerCase(term)))) {
      return weight;
    }
    return NO_SCORE;
  };

const termScore =
  (row: Memory) =>
  (term: string): number => {
    const weigh = weightOf(term);
    return (
      weigh(row.name, NAME_WEIGHT) +
      weigh(row.description, DESCRIPTION_WEIGHT) +
      weigh(row.content, CONTENT_WEIGHT) +
      weigh(row.tags, TAG_WEIGHT)
    );
  };

const scoreOf =
  (terms: readonly string[]) =>
  (row: Memory): number =>
    pipe(terms, Arr.map(termScore(row)), Num.sumAll);

export const findMemory = ({
  project,
  name,
}: MemoryKey): Effect.Effect<Option.Option<Memory>, StorageFailed, Database> =>
  query((db) =>
    db
      .select()
      .from(memory)
      .where(and(eq(memory.project, project), eq(memory.name, name)))
      .limit(ONE_ROW),
  ).pipe(Effect.map(Arr.head));

const reachCondition = (reach: Reach): Option.Option<SQL> => {
  if (reach.owner) {
    return Option.none();
  }
  const groups = pipe(
    reach.group,
    Option.map((group) => eq(memory.groupName, group)),
    Option.toArray,
  );
  return Option.fromNullishOr(or(eq(memory.groupName, NO_GROUP), ...groups));
};

const hasTag =
  (tag: Option.Option<string>) =>
  (row: Memory): boolean =>
    Option.match(tag, {
      onNone: () => true,
      onSome: (value) => Arr.contains(tagsOf(row), value),
    });

const tagCondition = (tag: Option.Option<string>): Option.Option<SQL> =>
  pipe(
    tag,
    Option.flatMap((value) =>
      anyTermMatches((pattern) => [like(memory.searchKey, pattern)])([value]),
    ),
  );

export const searchMemories = ({
  query: text,
  project,
  kind,
  tag,
  reach,
  limit,
}: MemoryQuery): Effect.Effect<Found, StorageFailed, Database> => {
  const terms = termsOf(text);
  const hasWanted = hasTag(tag);
  const rank = (matched: readonly Memory[]): Found => ({
    total: Arr.length(matched),
    rows: pipe(matched, Arr.sortWith(scoreOf(terms), Order.flip(Order.Number)), Arr.take(limit)),
  });
  const conditions = [
    eq(memory.retractedAt, NOT_RETRACTED),
    ...Option.toArray(reachCondition(reach)),
    ...pipe(
      kind,
      Option.map((value) => eq(memory.kind, value)),
      Option.toArray,
    ),
    ...pipe(tag, tagCondition, Option.toArray),
    ...pipe(
      project,
      Option.map((name) => eq(memory.project, name)),
      Option.toArray,
    ),
    ...Option.toArray(anyTermMatches((pattern) => [like(memory.searchKey, pattern)])(terms)),
  ];
  return query((db) =>
    db
      .select()
      .from(memory)
      .where(and(...conditions))
      .orderBy(desc(memory.updatedAt))
      .limit(CANDIDATE_LIMIT),
  ).pipe(Effect.map((rows) => pipe(rows, Arr.filter(hasWanted), rank)));
};
