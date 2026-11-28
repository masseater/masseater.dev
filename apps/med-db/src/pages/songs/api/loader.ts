import type { QueryClient } from "@tanstack/react-query";

import { publishedQueries } from "#/entities/catalog/index.ts";

export const loadSongsPage = (queryClient: QueryClient): Promise<unknown> =>
  queryClient.query(publishedQueries.songs);
