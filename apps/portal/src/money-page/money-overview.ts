import { Stack } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { AsyncResult } from "effect/reactivity";
import type { Html } from "effect/ui/html";

import type { OverviewValue, TransactionPageValue } from "#/money/index.ts";
import type { MoneySearchValue } from "#/routes/index.ts";

import { FlowCard } from "./flow-card.ts";
import { MoneyCharts, MoneyStats } from "./money-summary.ts";
import { PeriodForm } from "./period-form.ts";
import { TransactionsCard } from "./transactions-card.ts";

/** @stability experimental */
export const MoneyOverview = <Msg, Failure>({
  html,
  overview,
  page,
  search,
}: Readonly<{
  html: Html.H<Msg>;
  overview: OverviewValue;
  page: AsyncResult.AsyncResult<TransactionPageValue, Failure>;
  search: MoneySearchValue;
}>): HtmlElement<Msg, "div"> =>
  Stack(html.div, { gap: "lg" }).children(
    PeriodForm({ html, asOf: overview.asOf, period: overview.period }),
    MoneyStats({ html, overview }),
    FlowCard({ html, asOf: overview.asOf, flow: overview.flow, search }),
    MoneyCharts({ html, overview }),
    TransactionsCard({ html, page, period: overview.period, search, settings: overview.settings }),
  );
