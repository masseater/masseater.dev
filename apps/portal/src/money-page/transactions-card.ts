import { shown, verbatim } from "@r_masseater/plover";
import {
  Button,
  ButtonLink,
  Cluster,
  ColumnHeadings,
  HiddenInput,
  SearchForm,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableRow,
  Text,
  hrefOf,
} from "@r_masseater/plover/ui";
import type { Mark } from "@r_masseater/plover/ui";
import { Array as Arr, Option, Struct, pipe } from "effect";
import type { AsyncResult } from "effect/reactivity";
import type { Html } from "effect/ui/html";

import { accountLabel, categoryLabel } from "#/money-page/labels.ts";
import { signedYen } from "#/money/index.ts";
import type {
  PeriodValue,
  SettingsValue,
  TransactionPageValue,
  TransactionValue,
} from "#/money/index.ts";
import type { MoneySearchValue } from "#/routes/index.ts";
import { AppRoute } from "#/routes/index.ts";
import { Section, SelectField, messages } from "#/ui/index.ts";
import type { Choice } from "#/ui/index.ts";

type ColumnHeading = Parameters<typeof ColumnHeadings>[1][number];

type RegisteredTone = Parameters<typeof Mark>[1]["tone"];

const columns = (): readonly ColumnHeading[] => [
  { key: "date", label: messages.text("columnDate") },
  { key: "summary", label: messages.text("columnSummary") },
  { key: "category", label: messages.text("transactionsCardCategory") },
  { key: "account", label: messages.text("transactionsCardAccount") },
  { key: "amount", label: messages.text("columnAmount"), numeric: true },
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

const Subline = <Msg>(
  html: Html.H<Msg>,
  text: string | null,
): ReturnType<Html.H<Msg>["p"]["attr"]> | null =>
  pipe(
    Option.fromNullOr(text),
    Option.map((note) => Text(html.p, { size: "xs", quiet: true }).children(note)),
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
}>): ReturnType<Html.H<Msg>["td"]["attr"]> => {
  const category = labels.category(transaction.category);
  return TableCell(html).children(html.p.children(category), Subline(html, transaction.label));
};

const amountTone = (amount: number): Option.Option<RegisteredTone> =>
  pipe(
    Option.liftPredicate(amount, (value) => value > INCOME),
    Option.as<RegisteredTone>("income"),
  );

const categoryChoices = (settings: SettingsValue): readonly Choice[] =>
  pipe(
    settings.categories,
    Arr.map((category) => ({ value: category.id, label: verbatim(category.label) })),
  );

const accountChoices = (settings: SettingsValue): readonly Choice[] =>
  pipe(
    settings.accounts,
    Arr.map((account) => ({ value: account.id, label: verbatim(account.name) })),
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
}>): ReturnType<Html.H<Msg>["tr"]["attr"]> => {
  const description = verbatim(transaction.description);
  const tone = Option.getOrUndefined(amountTone(transaction.amount));
  return TableRow(html)
    .key(String(transaction.id))
    .children(
      TableCell(html, { numeric: true }).children(verbatim(transaction.date)),
      TableCell(html, { wrap: true }).children(
        html.p.children(description),
        Subline(html, transaction.memo),
      ),
      CategoryCell({ html, labels, transaction }),
      TableCell(html).children(labels.account(transaction.accountId)),
      Text(TableCell(html, { numeric: true }), {
        bold: true,
        tone,
      }).children(signedYen(transaction.amount)),
    );
};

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
}>): ReturnType<Html.H<Msg>["form"]["attr"]> =>
  Cluster(SearchForm(html, { action: FILTER_ACTION }), { gap: "sm", align: "end" }).children(
    HiddenInput(html, { name: "from", value: period.from }),
    HiddenInput(html, { name: "to", value: period.to }),
    SelectField({
      html,
      all: messages.text("transactionsCardAll"),
      choices: categoryChoices(settings),
      label: messages.text("transactionsCardCategory"),
      name: "category",
      value: search.category ?? "",
    }),
    SelectField({
      html,
      all: messages.text("transactionsCardAll"),
      choices: accountChoices(settings),
      label: messages.text("transactionsCardAccount"),
      name: "account",
      value: search.account ?? "",
    }),
    Button(html, { variant: "outline", props: { type: "submit" } }).children(
      messages.text("transactionsCardApply"),
    ),
  );

const PagerLink = <Msg>({
  html,
  label,
  search,
}: Readonly<{ html: Html.H<Msg>; label: string; search: MoneySearchValue }>): ReturnType<
  Html.H<Msg>["a"]["attr"]
> =>
  ButtonLink(html, { href: hrefOf(AppRoute, AppRoute.Money({ search })), variant: "outline" })
    .key(label)
    .children(label);

const Pager = <Msg>({
  html,
  next,
  search,
}: Readonly<{
  html: Html.H<Msg>;
  next: string | null;
  search: MoneySearchValue;
}>): ReturnType<Html.H<Msg>["nav"]["attr"]> =>
  Cluster(html.nav, { gap: "sm", justify: "end" }).children(
    pipe(
      Option.fromUndefinedOr(search.cursor),
      Option.map(() =>
        PagerLink({
          html,
          label: messages.text("transactionsCardFirst"),
          search: Struct.omit(search, CURSOR),
        }),
      ),
      Option.getOrNull,
    ),
    pipe(
      Option.fromNullOr(next),
      Option.map((cursor) =>
        PagerLink({
          html,
          label: messages.text("transactionsCardNext"),
          search: { ...search, cursor },
        }),
      ),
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
}>): readonly ReturnType<Html.H<Msg>["tr"]["attr"]>[] =>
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
}>): ReturnType<Html.H<Msg>["div"]["attr"]> =>
  Stack(html.div, { gap: "md" }).children(
    Arr.match(page.transactions, {
      onEmpty: () =>
        Text(html.p, { size: "sm", quiet: true }).children(messages.text("transactionsCardEmpty")),
      onNonEmpty: (transactions) =>
        Table(html, {
          label: messages.text("transactionsCardTable"),
          children: [
            ColumnHeadings(html, columns()),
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
}>): ReturnType<Html.H<Msg>["section"]["attr"]> => {
  const labels = { category: categoryLabel(settings), account: accountLabel(settings) };
  return Section({
    html,
    title: messages.text("transactionsCardTitle"),
    children: [
      Filters({ html, period, search, settings }),
      shown(html, page, (found) => TransactionList({ html, labels, page: found, search })),
    ],
  });
};
