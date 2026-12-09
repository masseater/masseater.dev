import {
  Button,
  ColumnHeadings,
  Table,
  TableBody,
  TableCell,
  TableRow,
} from "@masseater.dev/effect-ui";
import type { ColumnHeading, HtmlElement } from "@masseater.dev/effect-ui";
import { buttonVariants } from "@r_masseater/react-ui/button-variants";
import { Array as Arr, Option, Struct, pipe } from "effect";
import type { AsyncResult } from "effect/reactivity";
import type { Html } from "effect/ui/html";

import { accountLabel, categoryLabel } from "#/money-page/labels.ts";
import { MoneyLink, SIGNED_YEN } from "#/money/index.ts";
import type {
  PeriodValue,
  SettingsValue,
  TransactionPageValue,
  TransactionValue,
} from "#/money/index.ts";
import type { MoneySearchValue } from "#/routes/index.ts";
import { AppRoute } from "#/routes/index.ts";
import { Loaded, Section, SelectField } from "#/ui/index.ts";
import type { Choice } from "#/ui/index.ts";

/** @hime5 portal.transactions-card.text */
const TEXT = {
  title: "すべての出入金",
  empty: "条件に合う取引はありません",
  table: "出入金",
  category: "カテゴリー",
  account: "口座",
  all: "すべて",
  apply: "絞り込む",
  first: "最初のページ",
  next: "次の 100 件",
} as const;

/** @hime5 portal.transactions-card.columns */
const COLUMNS: readonly ColumnHeading[] = [
  { label: "日付", className: "w-28" },
  { label: "摘要" },
  { label: TEXT.category, className: "w-40" },
  { label: TEXT.account, className: "w-36" },
  { label: "金額", className: "w-32 text-right" },
];

/** @hime5 portal.transactions-card.cursor */
const CURSOR = ["cursor"] as const;

/** @hime5 portal.transactions-card.income */
const INCOME = 0;

/** @hime5 portal.money-page.transactions-card.labels */
type Labels = Readonly<{
  category: (id: string) => string;
  account: (id: string) => string;
}>;

const Subline = <Msg>(html: Html.H<Msg>, text: string | null): HtmlElement<Msg, "p"> | null =>
  pipe(
    Option.fromNullOr(text),
    Option.map((shown) => html.p.class("text-muted-foreground text-xs").children(shown)),
    Option.getOrNull,
  );

const CategoryCell = <Msg>({
  html,
  labels,
  transaction,
}: Readonly<{
  html: Html.H<Msg>;
  labels: Labels;
  transaction: TransactionValue;
}>): HtmlElement<Msg, "td"> => {
  const category = labels.category(transaction.category);
  return TableCell(html)
    .class("align-top")
    .children(html.p.children(category), Subline(html, transaction.label));
};

const categoryChoices = (settings: SettingsValue): readonly Choice[] =>
  pipe(
    settings.categories,
    Arr.map((category) => ({ value: category.id, label: category.label })),
  );

const accountChoices = (settings: SettingsValue): readonly Choice[] =>
  pipe(
    settings.accounts,
    Arr.map((account) => ({ value: account.id, label: account.name })),
  );

/** @hime5 portal.transactions-card.filter-action */
const FILTER_ACTION = AppRoute.printPath(AppRoute.Money({ search: {} }));

const TransactionRow = <Msg>({
  html,
  labels,
  transaction,
}: Readonly<{
  html: Html.H<Msg>;
  labels: Labels;
  transaction: TransactionValue;
}>): HtmlElement<Msg, "tr"> =>
  TableRow(html)
    .key(String(transaction.id))
    .children(
      TableCell(html).class("align-top tabular-nums").children(transaction.date),
      TableCell(html)
        .class("align-top whitespace-normal")
        .children(
          html.p.class("break-words").children(transaction.description),
          Subline(html, transaction.memo),
        ),
      CategoryCell({ html, labels, transaction }),
      TableCell(html).class("align-top").children(labels.account(transaction.accountId)),
      TableCell(html)
        .class("data-[in=true]:text-income-strong text-right align-top font-bold tabular-nums")
        .attr("data-in", String(transaction.amount > INCOME))
        .children(SIGNED_YEN.format(transaction.amount)),
    );

const Filters = <Msg>({
  html,
  period,
  search,
  settings,
}: Readonly<{
  html: Html.H<Msg>;
  period: PeriodValue;
  search: MoneySearchValue;
  settings: SettingsValue;
}>): HtmlElement<Msg, "form"> =>
  html.form
    .class("flex flex-wrap items-end gap-3")
    .attrs({ action: FILTER_ACTION, method: "get" })
    .children(
      html.input.attrs({ name: "from", type: "hidden", value: period.from }),
      html.input.attrs({ name: "to", type: "hidden", value: period.to }),
      SelectField({
        html,
        all: TEXT.all,
        choices: categoryChoices(settings),
        label: TEXT.category,
        name: "category",
        value: search.category ?? "",
      }),
      SelectField({
        html,
        all: TEXT.all,
        choices: accountChoices(settings),
        label: TEXT.account,
        name: "account",
        value: search.account ?? "",
      }),
      Button({ html, variant: "outline" }).attr("type", "submit").children(TEXT.apply),
    );

const PagerLink = <Msg>({
  html,
  label,
  search,
}: Readonly<{ html: Html.H<Msg>; label: string; search: MoneySearchValue }>): HtmlElement<
  Msg,
  "a"
> =>
  MoneyLink({ html, search })
    .key(label)
    .class(buttonVariants({ variant: "outline" }))
    .children(label);

const Pager = <Msg>({
  html,
  next,
  search,
}: Readonly<{
  html: Html.H<Msg>;
  next: string | null;
  search: MoneySearchValue;
}>): HtmlElement<Msg, "nav"> =>
  html.nav.class("flex justify-end gap-2").children(
    pipe(
      Option.fromUndefinedOr(search.cursor),
      Option.map(() => PagerLink({ html, label: TEXT.first, search: Struct.omit(search, CURSOR) })),
      Option.getOrNull,
    ),
    pipe(
      Option.fromNullOr(next),
      Option.map((cursor) => PagerLink({ html, label: TEXT.next, search: { ...search, cursor } })),
      Option.getOrNull,
    ),
  );

const rowsOf = <Msg>({
  html,
  labels,
  transactions,
}: Readonly<{
  html: Html.H<Msg>;
  labels: Labels;
  transactions: readonly TransactionValue[];
}>): readonly HtmlElement<Msg, "tr">[] =>
  pipe(
    transactions,
    Arr.map((transaction) => TransactionRow({ html, labels, transaction })),
  );

const TransactionList = <Msg>({
  html,
  labels,
  page,
  search,
}: Readonly<{
  html: Html.H<Msg>;
  labels: Labels;
  page: TransactionPageValue;
  search: MoneySearchValue;
}>): HtmlElement<Msg, "div"> =>
  html.div.class("flex flex-col gap-4").children(
    Arr.match(page.transactions, {
      onEmpty: () => html.p.class("text-muted-foreground text-sm").children(TEXT.empty),
      onNonEmpty: (transactions) =>
        Table({
          html,
          label: TEXT.table,
          children: [
            ColumnHeadings({ html, columns: COLUMNS }),
            TableBody(html).children(rowsOf({ html, labels, transactions })),
          ],
        }),
    }),
    Pager({ html, next: page.next, search }),
  );

/** @stability experimental */
export const TransactionsCard = <Msg, Failure>({
  html,
  page,
  period,
  search,
  settings,
}: Readonly<{
  html: Html.H<Msg>;
  page: AsyncResult.AsyncResult<TransactionPageValue, Failure>;
  period: PeriodValue;
  search: MoneySearchValue;
  settings: SettingsValue;
}>): HtmlElement<Msg, "section"> => {
  const labels = { category: categoryLabel(settings), account: accountLabel(settings) };
  return Section({
    html,
    title: TEXT.title,
    children: [
      Filters({ html, period, search, settings }),
      Loaded({
        html,
        result: page,
        onSuccess: (found) => TransactionList({ html, labels, page: found, search }),
      }),
    ],
  });
};
