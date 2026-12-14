import type { ReadHomeLive as server0 } from "#/read-catalog/read-home.server.ts";
import type { ReadHome as service0 } from "#/read-catalog/read-home.ts";
import type { ReadPeopleLive as server1 } from "#/read-catalog/read-people.server.ts";
import type { ReadPeople as service1 } from "#/read-catalog/read-people.ts";
import type { ReadPersonLive as server2 } from "#/read-catalog/read-person.server.ts";
import type { ReadPerson as service2 } from "#/read-catalog/read-person.ts";
import type { ReadSongLive as server3 } from "#/read-catalog/read-song.server.ts";
import type { ReadSong as service3 } from "#/read-catalog/read-song.ts";
import type { ReadSongsLive as server4 } from "#/read-catalog/read-songs.server.ts";
import type { ReadSongs as service4 } from "#/read-catalog/read-songs.ts";
import type { ReadVideoLive as server5 } from "#/read-catalog/read-video.server.ts";
import type { ReadVideo as service5 } from "#/read-catalog/read-video.ts";
import type { ReadVideosLive as server6 } from "#/read-catalog/read-videos.server.ts";
import type { ReadVideos as service6 } from "#/read-catalog/read-videos.ts";

import type { app } from "#/app.ts";
import type { theme } from "#/theme.ts";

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
    readonly theme: typeof theme;
  }
}

/** @stability experimental */
export type App = typeof app;
