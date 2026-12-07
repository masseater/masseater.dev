import { page } from "@masseater.dev/plover";
import type { PageMap } from "@masseater.dev/plover";

import { PersonPage } from "#/pages/person/index.ts";
import { SongPage } from "#/pages/song/index.ts";
import { VideoPage } from "#/pages/video/index.ts";
import type { AppRoute } from "#/shared/routes/index.ts";

import { keyOf, numbered } from "./page-head.ts";

/** @stability experimental */
export const detailPages: Pick<PageMap<typeof AppRoute>, "Video" | "Song" | "Person"> = {
  Video: page(VideoPage, { props: (route) => ({ route }), key: keyOf, head: numbered("メドレー") }),
  Song: page(SongPage, { props: (route) => ({ route }), key: keyOf, head: numbered("曲") }),
  Person: page(PersonPage, {
    props: (route) => ({ route }),
    key: keyOf,
    head: numbered("担当者"),
  }),
};
