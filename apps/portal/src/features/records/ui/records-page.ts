import { Option, Schema } from "effect";
import { Html } from "effect/ui/html";

import { AppRoute } from "#/shared/routes/index.ts";
import { Card, CardHeader, Loaded, SearchField } from "#/shared/ui/index.ts";
import { LifeList, ReadRecords } from "#/shared/watashi/index.ts";

/** @hime5 portal.records-page.text */
const TEXT = { search: "記録を探す", list: "ライフ記録" } as const;

/** @hime5 portal.records-page.action */
const ACTION = AppRoute.print(AppRoute.Records({ search: {} }));

/** @stability experimental */
export const RecordsPage = Html.component({
  name: "RecordsPage",
  props: Schema.Struct({ route: AppRoute.subset(["Records"]) }),
  model: Schema.Struct({}),
  message: Schema.Never,
  queries: {
    records: {
      query: ReadRecords,
      args: ({ props }) => ({ keyword: props.route.search.keyword }),
    },
  },
}).make({
  init: () => ({}),
  update: (step) => step.model,
  view: (html) =>
    Card(html).children(
      CardHeader({ html, title: TEXT.list, meta: Option.none() }).children(
        SearchField({
          html,
          action: ACTION,
          label: TEXT.search,
          value: html.props.route.search.keyword,
        }),
      ),
      Loaded({
        html,
        result: html.queries.records,
        onSuccess: ({ items }) => LifeList({ html, items, label: TEXT.list }),
      }),
    ),
});
