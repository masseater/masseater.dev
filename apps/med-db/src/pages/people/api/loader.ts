import type { QueryClient } from "@tanstack/react-query";

import { publishedQueries } from "#/entities/catalog/index.ts";

export const loadPeoplePage = (queryClient: QueryClient): Promise<unknown> =>
  queryClient.query(publishedQueries.people);
