import { containingPattern, searchKeyOf } from "@masseater.dev/like-pattern";
import { and, asc, eq, inArray, like } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import { Array as Arr, Boolean as Bool, Effect, Match, Option, pipe } from "effect";

import { InvalidRecord } from "#/api/index.ts";
import { query } from "#/db/index.server.ts";
import type { Build } from "#/db/index.server.ts";
import { CATEGORY_CHOICE, decide, normalized } from "#/ledger/categories.ts";
import type { Category, CategoryChoiceValue, Decision, Rule } from "#/ledger/categories.ts";

import { runAll } from "./database.server.ts";
import { categoryRules, transactions } from "./ledger.table.ts";

/** @hime5 watashi-mcp.ledger.category-store.category-choice */
export type CategoryChoice = Readonly<{
  transactionId: number;
  category: CategoryChoiceValue;
  label: Option.Option<string>;
}>;

/** @hime5 watashi-mcp.ledger.category-store.candidate */
type Candidate = Readonly<{
  id: number;
  amount: number;
  normalized: string;
  category: Category;
  label: string | null;
}>;

type Choice = Partial<typeof transactions.$inferInsert>;

/** @hime5 watashi-mcp.ledger.category-store.change */
type Change = Readonly<{ id: number; decision: Decision }>;

/** @hime5 watashi-mcp.category-store.server.ids-per-update */
const IDS_PER_UPDATE = 90;

/** @hime5 watashi-mcp.category-store.server.key-separator */
const KEY_SEPARATOR = "\u0000";

/** @hime5 watashi-mcp.category-store.server.user-rules */
export const userRules = query((db) =>
  db
    .select({
      pattern: categoryRules.pattern,
      category: categoryRules.category,
      label: categoryRules.label,
    })
    .from(categoryRules)
    .orderBy(asc(categoryRules.id)),
).pipe(
  Effect.map(
    Arr.map(({ pattern, category, label }): Rule => ({
      pattern,
      category,
      label: Option.fromNullOr(label),
    })),
  ),
);

const changesOf = (rules: readonly Rule[], rows: readonly Candidate[]): readonly Change[] => {
  const decideRow = decide(rules);
  return pipe(
    rows,
    Arr.map((row) => ({ id: row.id, decision: decideRow(row), row })),
    Arr.filter(
      ({ decision, row }) =>
        decision.category !== row.category || Option.getOrNull(decision.label) !== row.label,
    ),
    Arr.map(({ id, decision }) => ({ id, decision })),
  );
};

const updatesOf =
  (changes: readonly Change[]): Build<readonly BatchItem<"sqlite">[]> =>
  (db) =>
    pipe(
      changes,
      Arr.groupBy(({ decision }) =>
        Arr.join([decision.category, Option.getOrElse(decision.label, () => "")], KEY_SEPARATOR),
      ),
      Arr.fromRecord,
      Arr.flatMap(([, group]) =>
        pipe(
          group,
          Arr.map(({ id }) => id),
          Arr.chunksOf(IDS_PER_UPDATE),
          Arr.map((ids) =>
            db
              .update(transactions)
              .set({
                category: Arr.headNonEmpty(group).decision.category,
                label: Option.getOrNull(Arr.headNonEmpty(group).decision.label),
              })
              .where(inArray(transactions.id, ids)),
          ),
        ),
      ),
    );

const choiceOf = (category: CategoryChoiceValue, label: Option.Option<string>): Choice =>
  Match.value(category).pipe(
    Match.when(CATEGORY_CHOICE.auto, () => ({ manual: false })),
    Match.orElse((chosen) => ({ category: chosen, label: Option.getOrNull(label), manual: true })),
  );

const existing = (
  rows: readonly Readonly<{ id: number }>[],
  message: string,
): Effect.Effect<Readonly<{ id: number }>, InvalidRecord> =>
  pipe(
    rows,
    Arr.head,
    Effect.fromOption,
    Effect.mapError(() => InvalidRecord.make({ message })),
  );

/** @hime5 watashi-mcp.category-store.server.every-row */
const EVERY_ROW = "%";

const containing = (text: string): SQL => {
  const pattern = normalized(text);
  const literal = searchKeyOf(pattern) === pattern;
  return like(
    transactions.normalized,
    Bool.match(literal, {
      onTrue: () => containingPattern(pattern),
      onFalse: () => EVERY_ROW,
    }),
  );
};

const recategorize = Effect.fn("recategorize")(function* recategorize(
  rules: readonly Rule[],
  scope?: SQL,
) {
  const rows = yield* query((db) =>
    db
      .select({
        id: transactions.id,
        amount: transactions.amount,
        normalized: transactions.normalized,
        category: transactions.category,
        label: transactions.label,
      })
      .from(transactions)
      .where(and(eq(transactions.manual, false), scope)),
  );
  const changes = changesOf(rules, rows);
  yield* runAll(updatesOf(changes));
  return changes.length;
});

export const setCategory = Effect.fn("setCategory")(function* setCategory({
  transactionId,
  category,
  label,
}: CategoryChoice) {
  const where = eq(transactions.id, transactionId);
  const changed = yield* query((db) =>
    db
      .update(transactions)
      .set(choiceOf(category, label))
      .where(where)
      .returning({ id: transactions.id }),
  );
  yield* existing(changed, `取引 ${transactionId} はありません`);
  const rules = yield* userRules;
  yield* recategorize(rules, where);
  return yield* query((db) =>
    db
      .select({ id: transactions.id, category: transactions.category, label: transactions.label })
      .from(transactions)
      .where(where),
  );
});

export const setRule = Effect.fn("setRule")(function* setRule(rule: Rule) {
  const saved = { ...rule, pattern: normalized(rule.pattern) };
  const label = Option.getOrNull(saved.label);
  yield* query((db) =>
    db
      .insert(categoryRules)
      .values({ pattern: saved.pattern, category: saved.category, label })
      .onConflictDoUpdate({
        target: categoryRules.pattern,
        set: { category: saved.category, label },
      }),
  );
  const rules = yield* userRules;
  const recategorized = yield* recategorize(rules, containing(saved.pattern));
  return { pattern: saved.pattern, category: saved.category, label, recategorized };
});

export const deleteRule = Effect.fn("deleteRule")(function* deleteRule(text: string) {
  const pattern = normalized(text);
  const deleted = yield* query((db) =>
    db
      .delete(categoryRules)
      .where(eq(categoryRules.pattern, pattern))
      .returning({ id: categoryRules.id }),
  );
  yield* existing(deleted, `規則 ${pattern} はありません`);
  const rules = yield* userRules;
  const recategorized = yield* recategorize(rules, containing(pattern));
  return { deleted: pattern, recategorized };
});
