import { Array as Arr, pipe } from "effect";
import type { ReactNode } from "react";

import { songs } from "#/entities/song/index.ts";
import { site } from "#/shared/config/index.ts";
import { imagePriority } from "#/shared/lib/index.ts";

import { SongItem } from "./song-item.tsx";

export const SongListPage = (): ReactNode => (
  <div className="mx-auto flex w-full max-w-400 flex-col gap-10 px-4 py-8">
    <header className="flex items-baseline justify-between gap-4">
      <h1 className="font-display text-3xl">{site.name}</h1>
      <a
        className="text-foreground/70 hover:text-foreground text-sm underline-offset-4 hover:underline"
        href={site.homeUrl}
      >
        {site.homeLabel}
      </a>
    </header>
    <ul className="flex flex-col gap-12" role="list">
      {pipe(
        songs,
        Arr.map((song, index) => (
          <SongItem key={song.slug} priority={imagePriority(index)} song={song} />
        )),
      )}
    </ul>
  </div>
);
