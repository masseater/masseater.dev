import type { QueryClient } from "@tanstack/react-query";

import { publishedQueries } from "#/entities/catalog/index.ts";
import type { SongDetail } from "#/entities/catalog/index.ts";

export const loadSongPage = ({
  queryClient,
  id,
}: Readonly<{ queryClient: QueryClient; id: number }>): Promise<SongDetail> =>
  queryClient.query(publishedQueries.song(id));
