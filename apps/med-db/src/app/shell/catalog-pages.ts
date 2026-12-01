import type { Html } from "@effect/ui/html";

import { HomePage } from "#/pages/home/index.ts";
import { PeoplePage } from "#/pages/people/index.ts";
import { SearchPage } from "#/pages/search/index.ts";
import { SongsPage } from "#/pages/songs/index.ts";
import { VideosPage } from "#/pages/videos/index.ts";

import type { AppMsg } from "./app-message.ts";
import { mount } from "./mount-page.ts";
import type { Pages } from "./mount-page.ts";

/** @stability experimental */
export const catalogPages = (
  html: Html.H<AppMsg>,
): Pages<"Home" | "Search" | "Videos" | "Songs" | "People"> => ({
  Home: mount(html, HomePage),
  Search: mount(html, SearchPage),
  Videos: mount(html, VideosPage),
  Songs: mount(html, SongsPage),
  People: mount(html, PeoplePage),
});
