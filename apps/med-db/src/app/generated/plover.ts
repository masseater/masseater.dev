import type { ReadHomeLive as server0 } from "#/features/read-catalog/api/read-home.server.ts";
import type { ReadHome as service0 } from "#/features/read-catalog/api/read-home.ts";
import type { ReadPeopleLive as server1 } from "#/features/read-catalog/api/read-people.server.ts";
import type { ReadPeople as service1 } from "#/features/read-catalog/api/read-people.ts";
import type { ReadPersonLive as server2 } from "#/features/read-catalog/api/read-person.server.ts";
import type { ReadPerson as service2 } from "#/features/read-catalog/api/read-person.ts";
import type { ReadSongLive as server3 } from "#/features/read-catalog/api/read-song.server.ts";
import type { ReadSong as service3 } from "#/features/read-catalog/api/read-song.ts";
import type { ReadSongsLive as server4 } from "#/features/read-catalog/api/read-songs.server.ts";
import type { ReadSongs as service4 } from "#/features/read-catalog/api/read-songs.ts";
import type { ReadVideoLive as server5 } from "#/features/read-catalog/api/read-video.server.ts";
import type { ReadVideo as service5 } from "#/features/read-catalog/api/read-video.ts";
import type { ReadVideosLive as server6 } from "#/features/read-catalog/api/read-videos.server.ts";
import type { ReadVideos as service6 } from "#/features/read-catalog/api/read-videos.ts";

import type { app } from "#/app/app.ts";

/** @stability experimental */
export type { Register } from "@masseater.dev/plover/register";

declare module "@masseater.dev/plover/register" {
  interface Register {
    readonly remote:
      | typeof service0
      | typeof service1
      | typeof service2
      | typeof service3
      | typeof service4
      | typeof service5
      | typeof service6;
    readonly server:
      | typeof server0
      | typeof server1
      | typeof server2
      | typeof server3
      | typeof server4
      | typeof server5
      | typeof server6;
  }
}

/** @stability experimental */
export type App = typeof app;
