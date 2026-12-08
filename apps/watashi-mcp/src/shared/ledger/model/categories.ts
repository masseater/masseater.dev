import { Array as Arr, Boolean as Bool, Option, Schema, String as Str, pipe } from "effect";

/** @hime5 watashi-mcp.categories.categories-by-name */
export const CATEGORY = {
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
} as const;

/** @hime5 watashi-mcp.categories.categories */
export const CATEGORIES = [
  CATEGORY.salary,
  CATEGORY.business,
  CATEGORY.otherIncome,
  CATEGORY.housing,
  CATEGORY.food,
  CATEGORY.living,
  CATEGORY.infrastructure,
  CATEGORY.hobby,
  CATEGORY.otherExpense,
  CATEGORY.transfer,
] as const;

export const CategorySchema = Schema.Literals(CATEGORIES);

export type Category = typeof CategorySchema.Type;

/** @hime5 watashi-mcp.categories.category-choice-by-name */
export const CATEGORY_CHOICE = { auto: "auto" } as const;

/** @hime5 watashi-mcp.categories.category-choices */
export const CATEGORY_CHOICES = [...CATEGORIES, CATEGORY_CHOICE.auto] as const;

export const CategoryChoiceSchema = Schema.Literals(CATEGORY_CHOICES);

export type CategoryChoiceValue = typeof CategoryChoiceSchema.Type;

export type Flow = "income" | "expense" | "transfer";

export type Rule = Readonly<{ pattern: string; category: Category; label: Option.Option<string> }>;

export type Decision = Readonly<{ category: Category; label: Option.Option<string> }>;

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
    onTrue: (): Category => "other-income",
    onFalse: (): Category => "other-expense",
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
