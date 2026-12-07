import { Schema } from "effect";
import { Html } from "effect/ui/html";

import { SongListView } from "./song-list-view.ts";

/** @stability experimental */
export const SongListPage = Html.component({
  name: "SongListPage",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: (step) => step.model,
  view: (html) => SongListView(html),
});
