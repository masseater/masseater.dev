import {
  Array as Arr,
  Effect,
  HashSet,
  Option,
  Order,
  Record as Rec,
  String as Str,
  pipe,
} from "effect";

import type { StoreFailure } from "#/api/index.ts";
import type { Database } from "#/db/index.server.ts";
import { STANCE, TRAIT_KINDS, TRAIT_STORE } from "#/db/index.ts";
import type { Body } from "#/life-record/index.ts";
import { timeOut } from "#/life-record/index.ts";

import { GLOBAL, isActive, japaneseOf, keyText } from "./trait-state.ts";
import type { Evidence, JaRows, Japanese, TraitState } from "./trait-state.ts";
import { loadTraitJa, loadTraitVectors, loadTraits } from "./trait-store.server.ts";
import { relatedTo } from "./trait-vector.ts";
import type { Vector } from "./trait-vector.ts";

/** @hime5 watashi-mcp.trait-read.server.store */
const STORE = TRAIT_STORE.memory;

/** @hime5 watashi-mcp.trait-read.server.no-contradictions */
const NO_CONTRADICTIONS = 0;

const fieldOf = <Value>(key: string, value: Option.Option<Value>): Body =>
  Option.match(value, { onNone: () => ({}), onSome: (present) => ({ [key]: present }) });

const textField = (key: string, value: string): Body =>
  fieldOf(key, Option.liftPredicate(value, Str.isNonEmpty));

const countOf =
  (stance: Evidence["stance"]) =>
  (trait: TraitState): number =>
    pipe(
      trait.evidence,
      Arr.filter((item) => item.stance === stance),
    ).length;

const lastSeenOf = (trait: TraitState): Option.Option<string> =>
  pipe(
    trait.evidence,
    Arr.map((item) => item.observedAt),
    Arr.filter(Str.isNonEmpty),
    Arr.sortWith((at: string) => at, Order.String),
    Arr.last,
  );

/** @hime5 watashi-mcp.trait.trait-read.japanese-summary */
type JapaneseSummary = Body & Readonly<{ statement: string }>;

/** @hime5 watashi-mcp.trait.trait-read.trait-summary */
export type TraitSummary = Body &
  Readonly<{
    ref: string;
    store: typeof STORE;
    scope: string;
    statement: string;
    supports: number;
  }>;

const japaneseField = (japanese: Japanese): JapaneseSummary => ({
  statement: japanese.statement,
  ...textField("why", japanese.why),
});

const summaryOf =
  (rows: JaRows) =>
  (trait: TraitState): TraitSummary => ({
    ref: keyText(trait.key),
    store: STORE,
    scope: trait.scope,
    statement: trait.statement,
    ...textField("why", trait.why),
    ...fieldOf("ja", pipe(japaneseOf(rows)(trait), Option.map(japaneseField))),
    supports: countOf(STANCE.supports)(trait),
    ...fieldOf(
      "contradicts",
      Option.liftPredicate(
        countOf(STANCE.contradicts)(trait),
        (count) => count > NO_CONTRADICTIONS,
      ),
    ),
    ...fieldOf("lastSeen", pipe(lastSeenOf(trait), Option.map(timeOut))),
  });

const inScope =
  (scope: Option.Option<string>) =>
  (trait: TraitState): boolean =>
    Option.match(scope, {
      onNone: () => true,
      onSome: (wanted) => trait.scope === GLOBAL || trait.scope === wanted,
    });

const ofKind =
  (active: readonly TraitState[], rows: JaRows) =>
  (kind: TraitState["kind"]): readonly [string, readonly TraitSummary[]] => [
    kind,
    pipe(
      active,
      Arr.filter((trait) => trait.kind === kind),
      Arr.map(summaryOf(rows)),
    ),
  ];

/** @hime5 watashi-mcp.trait.trait-read.wanted */
export type Wanted = Readonly<{ scope: Option.Option<string>; topic: Option.Option<Vector> }>;

const inTopic =
  (related: Option.Option<HashSet.HashSet<string>>) =>
  (trait: TraitState): boolean =>
    Option.match(related, {
      onNone: () => true,
      onSome: (refs) => HashSet.has(refs, keyText(trait.key)),
    });

/** @hime5 watashi-mcp.trait.trait-read.loaded */
type Loaded = Readonly<{
  traits: readonly TraitState[];
  rows: JaRows;
  related: Option.Option<HashSet.HashSet<string>>;
}>;

const grouped = (
  { scope }: Wanted,
  { traits, rows, related }: Loaded,
): Readonly<Record<string, readonly TraitSummary[]>> => {
  const active = pipe(
    traits,
    Arr.filter(isActive),
    Arr.filter(inScope(scope)),
    Arr.filter(inTopic(related)),
    Arr.sortWith(countOf(STANCE.supports), Order.flip(Order.Number)),
  );
  return pipe(
    TRAIT_KINDS,
    Arr.map(ofKind(active, rows)),
    Arr.filter(([, items]) => Arr.isReadonlyArrayNonEmpty(items)),
    Rec.fromEntries,
  );
};

const relatedOf = (
  traits: readonly TraitState[],
  topic: Option.Option<Vector>,
): Effect.Effect<Option.Option<HashSet.HashSet<string>>, StoreFailure, Database> =>
  Option.match(topic, {
    onNone: () => Effect.succeedNone,
    onSome: (vector) =>
      loadTraitVectors.pipe(
        Effect.map((vectors) => Option.some(relatedTo({ traits, vectors, vector }))),
      ),
  });

export const profileTraits = Effect.fn(function* profileTraits(
  wanted: Wanted,
): Effect.fn.Return<Readonly<Record<string, readonly TraitSummary[]>>, StoreFailure, Database> {
  const traits = yield* loadTraits;
  const rows = yield* loadTraitJa;
  const related = yield* relatedOf(traits, wanted.topic);
  return grouped(wanted, { traits, rows, related });
});
