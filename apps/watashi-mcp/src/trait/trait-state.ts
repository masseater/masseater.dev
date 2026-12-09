import { Array as Arr, Option, Record as Rec, pipe } from "effect";

import { STANCE, TRAIT_STATUS } from "#/db/index.ts";
import type { OwnerTraitJa, Stance, TraitKind, TraitStatus } from "#/db/index.ts";
import type { ObservationValue, TraitSourceValue } from "#/trait/trait-analysis.ts";

/** @hime5 watashi-mcp.trait.trait-state.evidence */
export type Evidence = Readonly<{
  source: string;
  quote: string;
  stance: Stance;
  scope: string;
  observedAt: string;
}>;

/** @hime5 watashi-mcp.trait.trait-state.trait-key */
export type TraitKey = Readonly<{ existing: number }> | Readonly<{ created: number }>;

/** @hime5 watashi-mcp.trait.trait-state.trait-state */
export type TraitState = Readonly<{
  key: TraitKey;
  kind: TraitKind;
  scope: string;
  statement: string;
  why: string;
  status: TraitStatus;
  supersededBy: Option.Option<TraitKey>;
  evidence: readonly Evidence[];
}>;

/** @hime5 watashi-mcp.trait.trait-state.batch-source */
export type BatchSource = Readonly<{ source: TraitSourceValue; present: boolean }>;

/** @hime5 watashi-mcp.trait.trait-state.checked */
export type Checked = Readonly<{ accepted: readonly ObservationValue[]; rejected: number }>;

/** @hime5 watashi-mcp.trait.trait-state.plan */
export type Plan = Readonly<{ touched: readonly TraitState[]; created: number; retracted: number }>;

/** @hime5 watashi-mcp.trait.trait-state.candidates */
export type Candidates = Readonly<Record<string, readonly string[]>>;

/** @hime5 watashi-mcp.trait.trait-state.step */
export type Step = Readonly<{
  traits: readonly TraitState[];
  batch: readonly BatchSource[];
  observations: readonly ObservationValue[];
}>;

/** @hime5 watashi-mcp.trait.trait-state.japanese */
export type Japanese = Readonly<{ statement: string; why: string }>;

/** @hime5 watashi-mcp.trait.trait-state.ja-rows */
export type JaRows = Readonly<Record<string, OwnerTraitJa>>;

/** @hime5 watashi-mcp.trait-state.trait-prefix */
export const TRAIT_PREFIX = "owner_trait:";

/** @hime5 watashi-mcp.trait-state.global */
export const GLOBAL = "global";

export const traitRefOf = (id: number): string => `${TRAIT_PREFIX}${id}`;

export const keyText = (key: TraitKey): string => {
  if ("existing" in key) {
    return traitRefOf(key.existing);
  }
  return `new:${key.created}`;
};

export const isActive = (trait: TraitState): boolean => trait.status === TRAIT_STATUS.active;

export const idOf = (trait: TraitState): Option.Option<number> => {
  if ("existing" in trait.key) {
    return Option.some(trait.key.existing);
  }
  return Option.none();
};

export const japaneseOf =
  (rows: JaRows) =>
  (trait: TraitState): Option.Option<Japanese> =>
    pipe(
      idOf(trait),
      Option.flatMap((id) => Rec.get(rows, String(id))),
      Option.filter(
        (row) => row.sourceStatement === trait.statement && row.sourceWhy === trait.why,
      ),
      Option.map((row) => ({ statement: row.statement, why: row.why })),
    );

export const isCreated = (trait: TraitState): boolean => "created" in trait.key;

export const supportsOf = (trait: TraitState): readonly Evidence[] =>
  pipe(
    trait.evidence,
    Arr.filter((item) => item.stance === STANCE.supports),
  );

export const sameKey =
  (key: TraitKey) =>
  (trait: TraitState): boolean =>
    keyText(trait.key) === keyText(key);

export const updateWhere =
  ({
    matches,
    change,
  }: Readonly<{
    matches: (trait: TraitState) => boolean;
    change: (trait: TraitState) => TraitState;
  }>) =>
  (traits: readonly TraitState[]): readonly TraitState[] =>
    pipe(
      traits,
      Arr.map((trait) =>
        Option.match(Option.liftPredicate(trait, matches), {
          onNone: () => trait,
          onSome: change,
        }),
      ),
    );

export const withEvidence =
  (evidence: Evidence) =>
  (trait: TraitState): TraitState => ({
    ...trait,
    evidence: [
      ...pipe(
        trait.evidence,
        Arr.filter((item) => item.source !== evidence.source),
      ),
      evidence,
    ],
  });
