import type { QueryClient } from "@tanstack/react-query";

import { publishedQueries } from "#/entities/catalog/index.ts";

export const loadVideosPage = (queryClient: QueryClient): Promise<unknown> =>
  queryClient.query(publishedQueries.videos);
