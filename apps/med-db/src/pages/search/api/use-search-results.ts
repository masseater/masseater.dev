import { useSuspenseQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";

import { publishedQueries, searchCatalog } from "#/entities/catalog/index.ts";
import type { SearchResults } from "#/entities/catalog/index.ts";

const route = getRouteApi("/search");

export const useSearchResults = (): SearchResults => {
  const filter = route.useSearch();
  const { data: songs } = useSuspenseQuery(publishedQueries.songs);
  const { data: videos } = useSuspenseQuery(publishedQueries.videos);
  const { data: people } = useSuspenseQuery(publishedQueries.people);
  return searchCatalog(filter)({ songs, videos, people });
};
