import { verbatim } from "@r_masseater/plover";
import {
  Button,
  Cluster,
  NativeSelect,
  SearchForm,
  SelectOption,
  Text,
} from "@r_masseater/plover/ui";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { recentMonths } from "#/money-page/months.ts";
import type { PeriodValue } from "#/money/index.ts";
import { AppRoute } from "#/routes/index.ts";

type LocalizedText = ReturnType<typeof verbatim>;

/** @hime5 portal.period-form.action */
const ACTION = AppRoute.printPath(AppRoute.Money({ search: {} }));

const MonthOption = <Msg>({
  html,
  month,
  value,
}: Readonly<{ html: Html.H<Msg>; month: string; value: string }>): ReturnType<
  Html.H<Msg>["option"]["attr"]
> =>
  SelectOption(html, { value: month, selected: month === value })
    .key(month)
    .children(verbatim(month));

const optionsOf = <Msg>({
  html,
  months,
  value,
}: Readonly<{
  html: Html.H<Msg>;
  months: readonly string[];
  value: string;
}>): readonly ReturnType<Html.H<Msg>["option"]["attr"]>[] =>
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
  label: LocalizedText;
  months: readonly string[];
  name: string;
  value: string;
}>): ReturnType<Html.H<Msg>["select"]["attr"]> =>
  Text(NativeSelect(html, { label, name }), { numeric: true }).children(
    optionsOf({ html, months, value }),
  );

/** @stability experimental */
export const PeriodForm = <Msg>({
  html,
  asOf,
  period,
}: Readonly<{ html: Html.H<Msg>; asOf: string; period: PeriodValue }>): ReturnType<
  Html.H<Msg>["form"]["attr"]
> => {
  const months = recentMonths(asOf);
  const shownAsOf = messages.text("asOf", { time: verbatim(asOf) });
  return Cluster(SearchForm(html, { action: ACTION }).key(`${period.from}${period.to}`), {
    gap: "sm",
  }).children(
    MonthSelect({
      html,
      label: messages.text("periodFormFrom"),
      months,
      name: "from",
      value: period.from,
    }),
    Text(html.span, { size: "sm", quiet: true }).children(messages.text("periodFormBetween")),
    MonthSelect({
      html,
      label: messages.text("periodFormTo"),
      months,
      name: "to",
      value: period.to,
    }),
    Button(html, { variant: "outline", props: { type: "submit" } }).children(
      messages.text("periodFormShow"),
    ),
    Text(html.p, { size: "sm", quiet: true, numeric: true }).children(shownAsOf),
  );
};
