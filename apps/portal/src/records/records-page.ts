import { Schema } from "effect";
import { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { AppRoute } from "#/routes/index.ts";
import { Card, CardHeader, Loaded, SearchField } from "#/ui/index.ts";
import { LifeList, ReadRecords } from "#/watashi/index.ts";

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
  view: (html) => {
    const search = SearchField({
      html,
      action: ACTION,
      label: messages.text("recordsPageSearch"),
      value: html.props.route.search.keyword,
    });
    return Card(html).children(
      CardHeader({ html, title: messages.text("recordsPageList") }).children(search),
      Loaded({
        html,
        result: html.queries.records,
        onSuccess: ({ items }) =>
          LifeList({ html, items, label: messages.text("recordsPageList") }),
      }),
    );
  },
});
