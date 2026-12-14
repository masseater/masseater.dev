import { Button, NativeSelect } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { recentMonths } from "#/money-page/months.ts";
import type { PeriodValue } from "#/money/index.ts";
import { AppRoute } from "#/routes/index.ts";

/** @hime5 portal.period-form.action */
const ACTION = AppRoute.printPath(AppRoute.Money({ search: {} }));

const MonthOption = <Msg>({
  html,
  month,
  value,
}: Readonly<{ html: Html.H<Msg>; month: string; value: string }>): HtmlElement<Msg, "option"> =>
  html.option
    .key(month)
    .attr("value", month)
    .selected(month === value)
    .children(month);

const optionsOf = <Msg>({
  html,
  months,
  value,
}: Readonly<{
  html: Html.H<Msg>;
  months: readonly string[];
  value: string;
}>): readonly HtmlElement<Msg, "option">[] =>
  pipe(
    months,
    Arr.map((month) => MonthOption({ html, month, value })),
  );

const MonthSelect = <Msg>({
  html,
  label,
  months,
  name,
  value,
}: Readonly<{
  html: Html.H<Msg>;
  label: string;
  months: readonly string[];
  name: string;
  value: string;
}>): HtmlElement<Msg, "select"> =>
  NativeSelect(html)
    .class("tabular-nums")
    .attrs({ "aria-label": label, name })
    .children(optionsOf({ html, months, value }));

/** @stability experimental */
export const PeriodForm = <Msg>({
  html,
  asOf,
  period,
}: Readonly<{ html: Html.H<Msg>; asOf: string; period: PeriodValue }>): HtmlElement<
  Msg,
  "form"
> => {
  const months = recentMonths(asOf);
  const shownAsOf = messages.text("asOf", { time: verbatim(asOf) });
  return html.form
    .key(`${period.from}${period.to}`)
    .class("flex flex-wrap items-center gap-2")
    .attrs({ action: ACTION, method: "get" })
    .children(
      MonthSelect({
        html,
        label: messages.text("periodFormFrom"),
        months,
        name: "from",
        value: period.from,
      }),
      html.span.class("text-muted-foreground text-sm").children(messages.text("periodFormBetween")),
      MonthSelect({
        html,
        label: messages.text("periodFormTo"),
        months,
        name: "to",
        value: period.to,
      }),
      Button({ html, variant: "outline" })
        .attr("type", "submit")
        .children(messages.text("periodFormShow")),
      html.p.class("text-muted-foreground ms-auto text-sm tabular-nums").children(shownAsOf),
    );
};
