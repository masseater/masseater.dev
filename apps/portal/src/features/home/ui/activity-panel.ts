import { settled, together } from "@masseater.dev/plover";
import { Option, Schema, pipe } from "effect";
import { Html } from "effect/ui/html";

import { ReadMoney, ReadTransactions } from "#/shared/money/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";
import { ReadDecks } from "#/shared/slide/index.ts";
import { Loaded } from "#/shared/ui/index.ts";
import { ReadMemos, ReadRecords, ReadSessions } from "#/shared/watashi/index.ts";

import { ActivityCard } from "./activity-card.ts";

/** @hime5 portal.activity-panel.no-filter */
const NO_FILTER = {} as const;

/** @stability experimental */
export const ActivityPanel = Html.component({
  name: "ActivityPanel",
  props: Schema.Struct({ route: AppRoute.subset(["Home"]) }),
  model: Schema.Struct({}),
  message: Schema.Never,
  queries: {
    money: { query: ReadMoney, args: () => ({}) },
    month: {
      query: ReadTransactions,
      args: ({ queries }) =>
        pipe(
          settled(queries.money),
          Option.map((overview) => ({ from: overview.period.to, to: overview.period.to })),
          Option.getOrUndefined,
        ),
    },
    records: { query: ReadRecords, args: () => NO_FILTER },
    memos: { query: ReadMemos, args: () => NO_FILTER },
    sessions: { query: ReadSessions, args: () => ({}) },
    decks: { query: ReadDecks, args: () => ({}) },
  },
}).make({
  init: () => ({}),
  update: (step) => step.model,
  view: (html) => {
    const kind = Option.fromUndefinedOr(html.props.route.search.kind);
    const { queries } = html;
    return Loaded({
      html,
      result: together({
        overview: queries.money,
        month: queries.month,
        records: queries.records,
        memos: queries.memos,
        sessions: queries.sessions,
        decks: queries.decks,
      }),
      onSuccess: ({ overview, month, records, memos, sessions, decks }) =>
        ActivityCard({
          html,
          kind,
          data: {
            overview,
            transactions: month.transactions,
            records: records.items,
            memos: memos.items,
            sessions: sessions.sessions,
            decks,
          },
        }),
    });
  },
});
