import { Array as Arr, Boolean as Bool, Option, Schema, String as Str, pipe } from "effect";

/** @hime5 watashi-mcp.categories.category-choice-by-name */
export const CATEGORY_CHOICE = {
  salary: "salary",
  business: "business",
  otherIncome: "other-income",
  housing: "housing",
  food: "food",
  living: "living",
  infrastructure: "infrastructure",
  hobby: "hobby",
  otherExpense: "other-expense",
  transfer: "transfer",
  auto: "auto",
} as const;

export const CATEGORY = {
  salary: CATEGORY_CHOICE.salary,
  business: CATEGORY_CHOICE.business,
  otherIncome: CATEGORY_CHOICE.otherIncome,
  housing: CATEGORY_CHOICE.housing,
  food: CATEGORY_CHOICE.food,
  living: CATEGORY_CHOICE.living,
  infrastructure: CATEGORY_CHOICE.infrastructure,
  hobby: CATEGORY_CHOICE.hobby,
  otherExpense: CATEGORY_CHOICE.otherExpense,
  transfer: CATEGORY_CHOICE.transfer,
} as const;

export const CATEGORIES = [
  CATEGORY_CHOICE.salary,
  CATEGORY_CHOICE.business,
  CATEGORY_CHOICE.otherIncome,
  CATEGORY_CHOICE.housing,
  CATEGORY_CHOICE.food,
  CATEGORY_CHOICE.living,
  CATEGORY_CHOICE.infrastructure,
  CATEGORY_CHOICE.hobby,
  CATEGORY_CHOICE.otherExpense,
  CATEGORY_CHOICE.transfer,
] as const;

export const CategorySchema = Schema.Literals(CATEGORIES);

export type Category = typeof CategorySchema.Type;

export const CATEGORY_CHOICES = [...CATEGORIES, CATEGORY_CHOICE.auto] as const;

export const CategoryChoiceSchema = Schema.Literals(CATEGORY_CHOICES);

export type CategoryChoiceValue = typeof CategoryChoiceSchema.Type;

/** @hime5 watashi-mcp.ledger.categories.flow */
export type Flow = "income" | "expense" | "transfer";

/** @hime5 watashi-mcp.ledger.categories.rule */
export type Rule = Readonly<{ pattern: string; category: Category; label: Option.Option<string> }>;

/** @hime5 watashi-mcp.ledger.categories.decision */
export type Decision = Readonly<{ category: Category; label: Option.Option<string> }>;

/** @hime5 watashi-mcp.ledger.categories.described */
export type Described = Readonly<{ amount: number; normalized: string }>;

/** @hime5 watashi-mcp.categories.flows */
const FLOWS: Readonly<Record<Category, Flow>> = {
  salary: "income",
  business: "income",
  "other-income": "income",
  housing: "expense",
  food: "expense",
  living: "expense",
  infrastructure: "expense",
  hobby: "expense",
  "other-expense": "expense",
  transfer: "transfer",
};

/** @hime5 watashi-mcp.categories.category-labels */
export const CATEGORY_LABELS: Readonly<Record<Category, string>> = {
  salary: "給与",
  business: "事業・副業",
  "other-income": "その他の収入",
  housing: "住居",
  food: "食費",
  living: "生活",
  infrastructure: "インフラ",
  hobby: "趣味・娯楽",
  "other-expense": "その他の支出",
  transfer: "振替",
};

/** @hime5 watashi-mcp.categories.no-amount */
const NO_AMOUNT = 0;

export const flowOf = (category: Category): Flow => FLOWS[category];

const infrastructure = (pattern: string, label: string): Rule => ({
  pattern,
  category: CATEGORY.infrastructure,
  label: Option.some(label),
});

/** @hime5 watashi-mcp.categories.built-in-rules */
export const BUILT_IN_RULES: readonly Rule[] = [
  infrastructure("CLOUDFLARE", "Cloudflare"),
  infrastructure("ANTHROPIC", "Claude"),
  infrastructure("CLAUDE.AI", "Claude"),
  infrastructure("OPENROUTER", "OpenRouter"),
  infrastructure("FAL.AI", "fal"),
];

export const normalized = (text: string): string =>
  pipe(text, Str.normalize("NFKC"), Str.toUpperCase);

const fallbackOf = (amount: number): Decision => ({
  category: Bool.match(amount > NO_AMOUNT, {
    onTrue: (): Category => CATEGORY.otherIncome,
    onFalse: (): Category => CATEGORY.otherExpense,
  }),
  label: Option.none(),
});

export const decide = (rules: readonly Rule[]): ((described: Described) => Decision) => {
  const keyed = pipe(
    [...BUILT_IN_RULES, ...rules],
    Arr.map((rule) => ({ rule, key: normalized(rule.pattern) })),
  );
  return ({ amount, normalized: text }) =>
    pipe(
      keyed,
      Arr.findLast(({ key }) => Str.includes(key)(text)),
      Option.map(({ rule: { category, label } }): Decision => ({ category, label })),
      Option.getOrElse(() => fallbackOf(amount)),
    );
};
