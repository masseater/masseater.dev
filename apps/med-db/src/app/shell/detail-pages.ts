import type { Html } from "@effect/ui/html";

import { PersonPage } from "#/pages/person/index.ts";
import { SongPage } from "#/pages/song/index.ts";
import { VideoPage } from "#/pages/video/index.ts";

import type { AppMsg } from "./app-message.ts";
import { mount } from "./mount-page.ts";
import type { Pages } from "./mount-page.ts";

/** @stability experimental */
export const detailPages = (html: Html.H<AppMsg>): Pages<"Video" | "Song" | "Person"> => ({
  Video: mount(html, VideoPage),
  Song: mount(html, SongPage),
  Person: mount(html, PersonPage),
});
