import { Html } from "@effect/ui/html";
import { Option, Schema, pipe } from "effect";
import { AsyncResult } from "effect/reactivity";

import { ReadMoney, ReadTransactions } from "#/entities/money/index.ts";
import { ReadDecks } from "#/entities/slide/index.ts";
import { ReadMemos, ReadRecords, ReadSessions } from "#/entities/watashi/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";
import { Loaded } from "#/shared/ui/index.ts";

import { ActivityCard } from "./activity-card.ts";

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
          AsyncResult.value(queries.money),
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
      result: AsyncResult.all({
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
