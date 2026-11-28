import type { QueryClient } from "@tanstack/react-query";

import { publishedQueries } from "#/entities/catalog/index.ts";

export const loadSearchPage = (queryClient: QueryClient): Promise<unknown> =>
  Promise.all([
    queryClient.query(publishedQueries.songs),
    queryClient.query(publishedQueries.videos),
    queryClient.query(publishedQueries.people),
  ]);
