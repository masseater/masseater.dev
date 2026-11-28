import { homeRoute, searchRoute } from "./routes/home.ts";
import { peopleTree } from "./routes/people.ts";
import { rootRoute } from "./routes/root.ts";
import { songsTree } from "./routes/songs.ts";
import { videosTree } from "./routes/videos.ts";

export const routeTree = rootRoute.addChildren([
  homeRoute,
  searchRoute,
  videosTree,
  songsTree,
  peopleTree,
]);
