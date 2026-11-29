import { Html } from "@effect/ui/html";

import { deskQueries } from "#/widgets/desk/index.ts";

import {
  ExplorePageEvents,
  ExplorePageMessage,
  ExplorePageModel,
  ExplorePageProps,
} from "./messages.ts";

/** @stability experimental */
export const ExplorePageDef = Html.component({
  name: "ExplorePage",
  props: ExplorePageProps,
  model: ExplorePageModel,
  message: ExplorePageMessage,
  events: ExplorePageEvents,
  queries: deskQueries,
});
