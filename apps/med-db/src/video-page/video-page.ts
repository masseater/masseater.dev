import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

import { foundHead, videoMeta } from "#/catalog-views/index.ts";
import { ReadVideo } from "#/read-catalog/index.ts";
import { AppRoute } from "#/routes/index.ts";
import { LoadedFound, PageSections } from "#/ui/index.ts";

import { VideoHeader } from "./video-header.ts";
import { QuotedBySection, SetlistSection } from "./video-sections.ts";

/** @hime5 med-db.video-page.video-message */
const VideoMessage = UiSchema.TaggedEnum({ ClickedPlay: {} });

/** @stability experimental */
export const VideoPage = Html.component({
  name: "VideoPage",
  props: Schema.Struct({ route: AppRoute.subset(["Video"]) }),
  model: Schema.Struct({ playing: Schema.Boolean }),
  message: VideoMessage,
  queries: { video: { query: ReadVideo, args: ({ props }) => ({ id: props.route.params.id }) } },
}).make({
  init: () => ({ playing: false }),
  update: { ClickedPlay: (step) => step.evolve({ playing: true }) },
  head: ({ queries }) => foundHead(queries.video, videoMeta),
  view: (html, model) =>
    LoadedFound(html, {
      result: html.queries.video,
      shown: (video) => {
        const header = VideoHeader(html, {
          video,
          playing: model.playing,
          play: VideoMessage.ClickedPlay(),
        });
        return PageSections(html).children(
          header,
          SetlistSection(html, video),
          QuotedBySection(html, video),
        );
      },
    }),
});
