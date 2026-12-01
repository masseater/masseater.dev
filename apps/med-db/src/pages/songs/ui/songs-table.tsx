import { TableBody } from "@masseater.dev/ui/table";
import { useSuspenseQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { Array, pipe } from "effect";
import type { ReactNode } from "react";

import { filterSongs, publishedQueries } from "#/entities/catalog/index.ts";
import { TableHeadings } from "#/shared/ui/table-headings.tsx";
import { Table } from "#/shared/ui/table.tsx";

import { SongRow } from "./song-row.tsx";

const route = getRouteApi("/songs/");

const HEADINGS = ["曲", "アーティスト", "使用メドレー"];

export const SongsTable = ({ label }: Readonly<{ label: string }>): ReactNode => {
  const filter = route.useSearch();
  const { data: songs } = useSuspenseQuery({
    ...publishedQueries.songs,
    select: filterSongs(filter),
  });
  return (
    <Table label={label}>
      <TableHeadings labels={HEADINGS} />
      <TableBody>
        {pipe(
          songs,
          Array.map((song) => <SongRow key={song.id} song={song} />),
        )}
      </TableBody>
    </Table>
  );
};
