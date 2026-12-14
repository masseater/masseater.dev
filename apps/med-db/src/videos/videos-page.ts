import type { LocalizedText } from "@masseater.dev/plover";
import { Stack } from "@masseater.dev/plover/ui";
import { Option, Schema } from "effect";
import { Html } from "effect/ui/html";

import { filterVideos } from "#/catalog-views/index.ts";
import { ListMessage, ListModel, listInit, listUpdate } from "#/model/index.ts";
import { ReadVideos } from "#/read-catalog/index.ts";
import { AppRoute } from "#/routes/index.ts";
import { messages, ListResults, ListSearch, PageTitle } from "#/ui/index.ts";
import { VideoList } from "#/video/index.ts";

import { KindFilter } from "./kind-filter.ts";

const describe = ({
  uploader,
  partCount,
}: Readonly<{ uploader: string | null; partCount: number }>): LocalizedText =>
  Option.match(Option.fromNullOr(uploader), {
    onNone: () => messages.text("partCount", { count: partCount }),
    onSome: (name) => messages.text("uploaderParts", { uploader: name, count: partCount }),
  });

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
    return Stack(html.div, { gap: "lg" }).children(
      PageTitle(html, {
        title: messages.text("videosTitle"),
        description: messages.text("videosDescription"),
      }),
      ListSearch(html, { label: messages.text("videosFilter"), keyword: search.keyword }),
      KindFilter(html, search.kind),
      results,
    );
  },
});
