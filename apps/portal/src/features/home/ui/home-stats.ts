import type { HtmlElement } from "@masseater.dev/effect-ui";
import { together } from "@masseater.dev/plover";
import { Schema } from "effect";
import { Html } from "effect/ui/html";

import { homeStatsOf } from "#/features/home/model/home-stats.ts";
import type { StatsData } from "#/features/home/model/home-stats.ts";
import { ReadCredentials } from "#/shared/credential/index.ts";
import { ReadMoney, SIGNED_YEN, YEN } from "#/shared/money/index.ts";
import { Loaded, Stat } from "#/shared/ui/index.ts";
import { ReadRecords, ReadSessions } from "#/shared/watashi/index.ts";

/** @hime5 portal.home-stats.text */
const TEXT = {
  balance: "今月の収支",
  records: "今週のライフ記録",
  sessions: "今週の会話",
  attention: "要対応の認証情報",
  previous: "前週",
  missing: "未登録・未ログイン",
  unit: "件",
} as const;

/** @hime5 portal.home-stats.no-filter */
const NO_FILTER = {} as const;

const StatGrid = <Msg>({
  html,
  data,
}: Readonly<{ html: Html.H<Msg>; data: StatsData }>): HtmlElement<Msg, "div"> => {
  const stats = homeStatsOf(data);
  const flow = `収入 ${YEN.format(stats.income)} ・ 支出 ${YEN.format(stats.expense)}`;
  return html.div.class("grid min-w-0 gap-5 sm:grid-cols-2 xl:grid-cols-4").children(
    Stat({
      html,
      label: TEXT.balance,
      note: [flow],
      value: SIGNED_YEN.format(stats.income - stats.expense),
    }),
    Stat({
      html,
      label: TEXT.records,
      note: [`${TEXT.previous} ${stats.records.before}`],
      unit: TEXT.unit,
      value: stats.records.now,
    }),
    Stat({
      html,
      label: TEXT.sessions,
      note: [`${TEXT.previous} ${stats.sessions.before}`],
      unit: TEXT.unit,
      value: stats.sessions.now,
    }),
    Stat({
      html,
      label: TEXT.attention,
      note: [TEXT.missing],
      unit: TEXT.unit,
      value: String(stats.missing),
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
