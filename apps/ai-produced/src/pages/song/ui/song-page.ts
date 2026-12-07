import { Option, Schema } from "effect";
import { Html } from "effect/ui/html";

import { songOf } from "#/entities/song/index.ts";
import { NotFoundView } from "#/pages/not-found/index.ts";

import { SongView } from "./song-view.ts";

/** @stability experimental */
export const SongPage = Html.component({
  name: "SongPage",
  props: Schema.Struct({ slug: Schema.String }),
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: (step) => step.model,
  view: (html) =>
    Option.match(songOf(html.props.slug), {
      onNone: () => NotFoundView(html),
      onSome: ({ slug, title }) => SongView({ html, slug, title }),
    }),
});
