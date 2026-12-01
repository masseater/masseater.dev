import { Html } from "@effect/ui/html";
import { Array as Arr, Schema, String as Str, pipe } from "effect";

import { filterVideos } from "#/entities/catalog/index.ts";
import { VideoList } from "#/entities/video/index.ts";
import { ReadVideos } from "#/features/read-catalog/index.ts";
import { REVEAL_STEP, revealMore } from "#/shared/lib/revealed.ts";
import { ListMessage, ListModel, searchingFor } from "#/shared/model/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";
import { ListResults, ListSearch, PageTitle } from "#/shared/ui/index.ts";

import { KindFilter } from "./kind-filter.ts";

const TITLE = "メドレー";
const DESCRIPTION = "登録されているメドレー・合作の一覧です。";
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
  init: () => ({ shown: REVEAL_STEP }),
  update: {
    ReachedEnd: (step) => step.evolve({ shown: revealMore }),
    TypedKeyword: (step, { keyword }) =>
      step.evolve({ shown: () => REVEAL_STEP }).run(searchingFor(step.props.route, keyword)),
    SubmittedKeyword: (step) => step.model,
  },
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
