import { Array as Arr, pipe } from "effect";

import { homeMeta, listMetas } from "#/entities/catalog/index.ts";
import type { PageSettings } from "#/features/publish-catalog/lib/page-html.ts";

import type { Published } from "./bucket.server.ts";
import { pageObject } from "./published-object.server.ts";

const ROBOTS = "User-agent: *\nAllow: /\n";

export const staticPages = (settings: PageSettings): readonly Published[] => [
  ...pipe(
    [homeMeta, listMetas.videos, listMetas.songs, listMetas.people, listMetas.search],
    Arr.map(pageObject(settings)),
  ),
  { path: "robots.txt", body: ROBOTS, contentType: "text/plain; charset=utf-8" },
];
