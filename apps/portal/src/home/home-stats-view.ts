import { formatNumber, together, verbatim } from "@masseater.dev/plover";
import { Grid } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Schema } from "effect";
import { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { ReadCredentials } from "#/credential/index.ts";
import { homeStatsOf } from "#/home/home-stats.ts";
import type { StatsData } from "#/home/home-stats.ts";
import { ReadMoney, signedYen, yen } from "#/money/index.ts";
import { Loaded, Stat } from "#/ui/index.ts";
import { ReadRecords, ReadSessions } from "#/watashi/index.ts";

/** @hime5 portal.home-stats.no-filter */
const NO_FILTER = {} as const;

const StatGrid = <Msg>({
  html,
  data,
}: Readonly<{ html: Html.H<Msg>; data: StatsData }>): HtmlElement<Msg, "div"> => {
  const stats = homeStatsOf(data);
  const flow = messages.text("flowLine", {
    income: yen(stats.income),
    expense: yen(stats.expense),
  });
  return Grid(html.div, { gap: "lg", min: "sm" }).children(
    Stat({
      html,
      label: messages.text("homeStatsViewBalance"),
      note: [flow],
      value: signedYen(stats.income - stats.expense),
    }),
    Stat({
      html,
      label: messages.text("homeStatsViewRecords"),
      note: [messages.text("previousCount", { count: stats.records.before })],
      unit: messages.text("homeStatsViewUnit"),
      value: verbatim(stats.records.now),
    }),
    Stat({
      html,
      label: messages.text("homeStatsViewSessions"),
      note: [messages.text("previousCount", { count: stats.sessions.before })],
      unit: messages.text("homeStatsViewUnit"),
      value: verbatim(stats.sessions.now),
    }),
    Stat({
      html,
      label: messages.text("homeStatsViewAttention"),
      note: [messages.text("homeStatsViewMissing")],
      unit: messages.text("homeStatsViewUnit"),
      value: formatNumber(stats.missing),
    }),
  );
};

/** @stability experimental */
export const HomeStats = Html.component({
  name: "HomeStats",
  props: Schema.Struct({}),
  model: Schema.Struct({}),
  message: Schema.Never,
  queries: {
    money: { query: ReadMoney, args: () => ({}) },
    records: { query: ReadRecords, args: () => NO_FILTER },
    sessions: { query: ReadSessions, args: () => ({}) },
    credentials: { query: ReadCredentials, args: () => ({}) },
  },
}).make({
  init: () => ({}),
  update: (step) => step.model,
  view: (html) =>
    Loaded({
      html,
      result: together({
        overview: html.queries.money,
        records: html.queries.records,
        sessions: html.queries.sessions,
        credentials: html.queries.credentials,
      }),
      onSuccess: ({ overview, records, sessions, credentials }) =>
        StatGrid({
          html,
          data: { overview, records: records.items, sessions: sessions.sessions, credentials },
        }),
    }),
});
