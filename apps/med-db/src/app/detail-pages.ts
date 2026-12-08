import { page } from "@masseater.dev/plover";
import type { PageMap } from "@masseater.dev/plover";

import { PersonPage } from "#/features/person/index.ts";
import { SongPage } from "#/features/song/index.ts";
import { VideoPage } from "#/features/video/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";

import { numbered } from "./page-head.ts";

/** @hime5 med-db.detail-pages.detail-pages @stability experimental */
export const detailPages: Pick<PageMap<typeof AppRoute>, "Video" | "Song" | "Person"> = {
  Video: page(VideoPage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: numbered("メドレー"),
  }),
  Song: page(SongPage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: numbered("曲"),
  }),
  Person: page(PersonPage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: numbered("担当者"),
  }),
};
