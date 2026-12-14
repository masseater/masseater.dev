import { settled } from "@masseater.dev/plover";
import { Stack } from "@masseater.dev/plover/ui";
import { Option, Record as Rec, Schema, String as Str, pipe } from "effect";
import { Html } from "effect/ui/html";

import { ReadMoney, ReadTransactions } from "#/money/index.ts";
import type { OverviewValue, TransactionsInputValue } from "#/money/index.ts";
import { AppRoute } from "#/routes/index.ts";
import type { MoneySearchValue } from "#/routes/index.ts";
import { Loaded } from "#/ui/index.ts";

import { MoneyOverview } from "./money-overview.ts";

const transactionArgs = ({
  overview,
  search,
}: Readonly<{
  overview: OverviewValue;
  search: MoneySearchValue;
}>): TransactionsInputValue => ({
  from: overview.period.from,
  to: overview.period.to,
  ...Rec.getSomes({
    cursor: Option.fromUndefinedOr(search.cursor),
    account: Option.filter(Option.fromUndefinedOr(search.account), Str.isNonEmpty),
    category: Option.filter(Option.fromUndefinedOr(search.category), Str.isNonEmpty),
  }),
});

/** @stability experimental */
export const MoneyPage = Html.component({
  name: "MoneyPage",
  props: Schema.Struct({ route: AppRoute.subset(["Money"]) }),
  model: Schema.Struct({}),
  message: Schema.Never,
  queries: {
    money: {
      query: ReadMoney,
      args: ({ props }) => ({ from: props.route.search.from, to: props.route.search.to }),
    },
    transactions: {
      query: ReadTransactions,
      args: ({ props, queries }) =>
        pipe(
          settled(queries.money),
          Option.map((overview) => transactionArgs({ overview, search: props.route.search })),
          Option.getOrUndefined,
        ),
    },
  },
}).make({
  init: () => ({}),
  update: (step) => step.model,
  view: (html) => {
    const { search } = html.props.route;
    return Stack(html.div, { gap: "lg" }).children(
      Loaded({
        html,
        result: html.queries.money,
        onSuccess: (overview) =>
          MoneyOverview({ html, overview, page: html.queries.transactions, search }),
      }),
    );
  },
});
