import { queryOptions } from "@tanstack/react-query";
import type { QueryClient } from "@tanstack/react-query";

import { publishedQueries } from "#/entities/catalog/index.ts";

const { home } = publishedQueries;

export const statsQuery = queryOptions({ ...home, select: (data) => data.stats });

export const videosQuery = queryOptions({ ...home, select: (data) => data.videos });

export const songsQuery = queryOptions({ ...home, select: (data) => data.songs });

export const peopleQuery = queryOptions({ ...home, select: (data) => data.people });

export const loadHomePage = (queryClient: QueryClient): Promise<unknown> => queryClient.query(home);
