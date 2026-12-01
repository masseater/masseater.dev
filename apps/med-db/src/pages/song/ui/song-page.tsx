import type { ReactNode } from "react";

import { PageSections } from "#/shared/ui/page-sections.tsx";

import { AdjacentSongs } from "./adjacent-songs.tsx";
import { DirectUsage } from "./direct-usage.tsx";
import { IndirectUsage } from "./indirect-usage.tsx";
import { LayeredSongs } from "./layered-songs.tsx";
import { SongFacts } from "./song-facts.tsx";
import { SongHeader } from "./song-header.tsx";

export const SongPage = (): ReactNode => (
  <PageSections>
    <SongHeader />
    <SongFacts />
    <AdjacentSongs />
    <LayeredSongs />
    <DirectUsage />
    <IndirectUsage />
  </PageSections>
);
