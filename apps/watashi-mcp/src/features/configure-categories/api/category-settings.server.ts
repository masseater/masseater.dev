import { Array as Arr, Effect, Option, pipe } from "effect";

import { listAccounts, userRules } from "#/shared/ledger/index.server.ts";
import { BUILT_IN_RULES, CATEGORIES, CATEGORY_LABELS, flowOf } from "#/shared/ledger/index.ts";
import type { Rule } from "#/shared/ledger/index.ts";

/** @hime5 watashi-mcp.category-settings.server.category-list */
const CATEGORY_LIST = pipe(
  CATEGORIES,
  Arr.map((id) => ({ id, label: CATEGORY_LABELS[id], flow: flowOf(id) })),
);

const plainRules = Arr.map(({ pattern, category, label }: Rule) => ({
  pattern,
  category,
  label: Option.getOrNull(label),
}));

/** @hime5 watashi-mcp.category-settings.server.settings */
export const settings = Effect.all(
  { accounts: listAccounts, rules: userRules },
  { concurrency: 1 },
).pipe(
  Effect.map(({ accounts, rules }) => ({
    accounts,
    categories: CATEGORY_LIST,
    rules: { builtIn: plainRules(BUILT_IN_RULES), user: plainRules(rules) },
  })),
);
