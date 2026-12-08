import { Array as Arr, Schema, String as Str, pipe } from "effect";
import { Html } from "effect/ui/html";

import { filterVideos } from "#/shared/catalog-views/index.ts";
import { ListMessage, ListModel, listInit, listUpdate } from "#/shared/model/index.ts";
import { ReadVideos } from "#/shared/read-catalog/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";
import { ListResults, ListSearch, PageTitle } from "#/shared/ui/index.ts";
import { VideoList } from "#/shared/video/index.ts";

import { KindFilter } from "./kind-filter.ts";

/** @hime5 med-db.videos-page.title */
const TITLE = "メドレー";

/** @hime5 med-db.videos-page.description */
const DESCRIPTION = "登録されているメドレー・合作の一覧です。";

/** @hime5 med-db.videos-page.filter-label */
const FILTER_LABEL = "タイトル・動画ID・投稿者";

const describe = ({
  uploader,
  partCount,
}: Readonly<{ uploader: string | null; partCount: number }>): string =>
  pipe(
    [uploader ?? "", `${partCount.toString()} パート`],
    Arr.filter(Str.isNonEmpty),
    Arr.join("・"),
  );

/** @stability experimental */
export const VideosPage = Html.component({
  name: "VideosPage",
  props: Schema.Struct({ route: AppRoute.subset(["Videos"]) }),
  model: ListModel,
  message: ListMessage,
  queries: { videos: { query: ReadVideos, args: () => ({}) } },
}).make({
  init: listInit,
  update: listUpdate,
  view: (html, model) => {
    const { search } = html.props.route;
    const results = ListResults(html, {
      result: html.queries.videos,
      filter: filterVideos(search),
      shown: model.shown,
      render: (videos) => VideoList(html, { videos, describe }),
    });
    return html.div
      .class("flex flex-col gap-6")
      .children(
        PageTitle(html, { title: TITLE, description: DESCRIPTION }),
        ListSearch(html, { label: FILTER_LABEL, keyword: search.keyword }),
        KindFilter(html, search.kind),
        results,
      );
  },
});
