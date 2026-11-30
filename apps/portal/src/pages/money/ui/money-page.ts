import { Html } from "@effect/ui/html";
import { Option, Record as Rec, Schema, String as Str, pipe } from "effect";
import { AsyncResult } from "effect/reactivity";

import { ReadMoney, ReadTransactions } from "#/entities/money/index.ts";
import type { OverviewValue, TransactionsInputValue } from "#/entities/money/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";
import type { MoneySearchValue } from "#/shared/routes/index.ts";
import { Loaded } from "#/shared/ui/index.ts";

import { FlowCard } from "./flow-card.ts";
import { MoneyCharts, MoneyStats } from "./money-summary.ts";
import { PeriodForm } from "./period-form.ts";
import { TransactionsCard } from "./transactions-card.ts";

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
          AsyncResult.value(queries.money),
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
    return html.div.class("flex min-w-0 flex-col gap-5").children(
      Loaded({
        html,
        result: html.queries.money,
        onSuccess: (overview) =>
          html.div.class("flex min-w-0 flex-col gap-5").children(
            PeriodForm({ html, asOf: overview.asOf, period: overview.period }),
            MoneyStats({ html, overview }),
            FlowCard({ html, asOf: overview.asOf, flow: overview.flow, search }),
            MoneyCharts({ html, overview }),
            TransactionsCard({
              html,
              page: html.queries.transactions,
              period: overview.period,
              search,
              settings: overview.settings,
            }),
          ),
      }),
    );
  },
});
